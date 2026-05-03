"""Workflows API Endpoints"""
from fastapi import APIRouter, HTTPException
from typing import Optional
from pydantic import BaseModel

from app.workflows.storage import (
    get_all_workflows, get_workflow, update_workflow_status,
    get_logs, get_followups, get_email_template, update_email_template,
    get_inventory_alerts,
)
from app.workflows.models import (
    Workflow,
    WorkflowLog,
    FollowUp,
    EmailTemplate,
    WorkflowStatus,
    LogStatus,
)
from app.workflows.engine import get_workflow_engine

router = APIRouter()


# Request/Response Models
class ToggleWorkflowRequest(BaseModel):
    status: WorkflowStatus


class TriggerEventRequest(BaseModel):
    event_name: str
    event_data: dict


class EmailTemplateUpdate(BaseModel):
    from_email: str
    subject: str
    body: str


@router.get("/workflows")
def list_workflows():
    """Get all workflows"""
    try:
        workflows = get_all_workflows()
        
        # Calculate stats
        total = len(workflows)
        active = sum(1 for w in workflows if w.status == WorkflowStatus.ACTIVE)
        paused = sum(1 for w in workflows if w.status == WorkflowStatus.PAUSED)
        error = sum(1 for w in workflows if w.status == WorkflowStatus.ERROR)
        
        # Calculate overall success rate
        total_runs = sum(w.total_runs for w in workflows)
        total_success = sum(w.success_count for w in workflows)
        success_rate = (total_success / total_runs * 100) if total_runs > 0 else 0
        
        # Get today's failures
        from datetime import datetime
        today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        all_logs = get_logs(limit=1000)
        failures_today = sum(
            1 for log in all_logs
            if log.timestamp >= today_start and log.status == LogStatus.FAILED
        )
        runs_today = sum(1 for log in all_logs if log.timestamp >= today_start)
        open_inventory_alerts = len(get_inventory_alerts(limit=500))
        
        # Serialize workflows ensuring enums are strings and adding computed fields
        def serialize_workflow(w):
            w_dict = w.dict()
            # Add computed success_rate
            w_dict['success_rate'] = w.success_rate
            # Ensure enums are serialized as their string values
            if hasattr(w.category, 'value'):
                w_dict['category'] = w.category.value
            if hasattr(w.status, 'value'):
                w_dict['status'] = w.status.value
            if hasattr(w.trigger_type, 'value'):
                w_dict['trigger_type'] = w.trigger_type.value
            return w_dict
        
        return {
            "success": True,
            "workflows": [serialize_workflow(w) for w in workflows],
            "stats": {
                "total": total,
                "active": active,
                "paused": paused,
                "error": error,
                "success_rate": round(success_rate, 1),
                "failures_today": failures_today,
                "runs_today": runs_today,
                "open_inventory_alerts": open_inventory_alerts,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _serialize_workflow_log(log: WorkflowLog) -> dict:
    d = log.dict()
    if hasattr(log.status, "value"):
        d["status"] = log.status.value
    return d


@router.get("/workflows/logs")
def get_workflow_logs(workflow_id: Optional[str] = None, limit: int = 100):
    """Get workflow execution logs (static path — must be before /workflows/{workflow_id})"""
    try:
        logs = get_logs(workflow_id=workflow_id, limit=limit)
        return {"success": True, "logs": [_serialize_workflow_log(log) for log in logs]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workflows/followups")
def get_crm_followups():
    """Get CRM follow-ups created by workflows"""
    try:
        followups = get_followups()
        return {"success": True, "followups": [f.dict() for f in followups]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workflows/inventory-alerts")
def get_workflow_inventory_alerts(limit: int = 50):
    """Low-stock alerts created by the Low Stock Alert workflow"""
    try:
        alerts = get_inventory_alerts(limit=limit)
        return {"success": True, "alerts": [a.dict() for a in alerts]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/workflows/trigger")
def trigger_workflow_event(request: TriggerEventRequest):
    """Manually trigger a workflow event (for testing)"""
    try:
        engine = get_workflow_engine()
        engine.trigger_event(request.event_name, request.event_data)
        return {
            "success": True,
            "message": f"Event '{request.event_name}' triggered successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workflows/{workflow_id}")
def get_workflow_detail(workflow_id: str):
    """Get workflow details"""
    try:
        workflow = get_workflow(workflow_id)
        if not workflow:
            raise HTTPException(status_code=404, detail="Workflow not found")
        
        # Get logs for this workflow
        logs = get_logs(workflow_id=workflow_id, limit=50)
        
        # Serialize workflow with computed fields
        workflow_dict = workflow.dict()
        workflow_dict['success_rate'] = workflow.success_rate
        # Ensure enums are strings
        if hasattr(workflow.category, 'value'):
            workflow_dict['category'] = workflow.category.value
        if hasattr(workflow.status, 'value'):
            workflow_dict['status'] = workflow.status.value
        if hasattr(workflow.trigger_type, 'value'):
            workflow_dict['trigger_type'] = workflow.trigger_type.value
        
        # Serialize logs ensuring enum conversion
        def serialize_log(log):
            l_dict = log.dict()
            if hasattr(log.status, 'value'):
                l_dict['status'] = log.status.value
            return l_dict
        
        # Get email template if applicable
        template = None
        if workflow.action_config.get("type") == "send_email":
            template_id = workflow.action_config.get("template_id")
            if template_id:
                template = get_email_template(template_id)
        
        return {
            "success": True,
            "workflow": workflow_dict,
            "logs": [serialize_log(log) for log in logs],
            "email_template": template.dict() if template else None
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/workflows/{workflow_id}/toggle")
def toggle_workflow(workflow_id: str, request: ToggleWorkflowRequest):
    """Toggle workflow status (active/paused)"""
    try:
        success = update_workflow_status(workflow_id, request.status)
        if not success:
            raise HTTPException(status_code=404, detail="Workflow not found")
        
        return {
            "success": True,
            "message": f"Workflow status updated to {request.status}"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/workflows/{workflow_id}/template")
def get_workflow_email_template(workflow_id: str):
    """Get email template for workflow"""
    try:
        template = get_email_template(workflow_id)
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        
        return {
            "success": True,
            "template": template.dict()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/workflows/{workflow_id}/template")
def update_workflow_email_template(workflow_id: str, request: EmailTemplateUpdate):
    """Update email template for workflow"""
    try:
        template = EmailTemplate(
            workflow_id=workflow_id,
            from_email=request.from_email,
            subject=request.subject,
            body=request.body
        )
        
        success = update_email_template(template)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to update template")
        
        return {
            "success": True,
            "message": "Email template updated successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
