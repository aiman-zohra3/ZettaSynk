"""In-memory storage for workflows and logs"""
import logging
import threading
from typing import Dict, List, Optional, Any
from datetime import datetime
from .models import (
    Workflow,
    WorkflowLog,
    FollowUp,
    EmailTemplate,
    InventoryAlert,
    WorkflowStatus,
    WorkflowCategory,
    TriggerType,
    LogStatus,
)
from . import persistence as _wf_persist

logger = logging.getLogger(__name__)

# In-memory storage
workflows_db: Dict[str, Workflow] = {}
logs_db: List[WorkflowLog] = []
followups_db: List[FollowUp] = []
inventory_alerts_db: List[InventoryAlert] = []
email_templates_db: Dict[str, EmailTemplate] = {}

# Auto-increment IDs
_log_id_counter = 1
_followup_id_counter = 1
_inventory_alert_id_counter = 1

# Cooldown so listing products does not spam workflow logs (seconds)
_low_stock_emit_last: Dict[int, datetime] = {}
LOW_STOCK_EMIT_COOLDOWN_SECONDS = 900


def init_default_workflows():
    """Initialize default workflows"""
    global workflows_db
    
    # CRM Follow-up Workflow
    workflows_db["crm_followup"] = Workflow(
        id="crm_followup",
        name="Auto Follow-up Reminder",
        description="Creates follow-up reminders 24h ahead when leads are created or moved to New, Qualified, or Proposition",
        category=WorkflowCategory.CRM,
        status=WorkflowStatus.ACTIVE,
        trigger_type=TriggerType.EVENT,
        trigger_config={
            "events": ["lead_created", "lead_stage_changed"],
            "stages": ["new", "qualified", "proposition"]
        },
        action_config={
            "type": "create_followup",
            "delay_hours": 24
        },
        success_count=0,
        failure_count=0,
        total_runs=0
    )
    
    # Qualified Lead Email Workflow
    workflows_db["qualified_email"] = Workflow(
        id="qualified_email",
        name="Qualified Lead Email",
        description="Sends email to the lead when the pipeline stage changes to Qualified only",
        category=WorkflowCategory.CRM,
        status=WorkflowStatus.ACTIVE,
        trigger_type=TriggerType.EVENT,
        trigger_config={
            "event": "lead_stage_changed",
            "target_stage": "qualified"
        },
        action_config={
            "type": "send_email",
            "template_id": "qualified_email"
        },
        success_count=0,
        failure_count=0,
        total_runs=0
    )
    
    # Low Stock Alert Workflow
    workflows_db["low_stock_alert"] = Workflow(
        id="low_stock_alert",
        name="Low Stock Alert",
        description="Triggers when forecasted quantity is at least 30% below on hand (shortfall vs physical stock)",
        category=WorkflowCategory.INVENTORY,
        status=WorkflowStatus.ACTIVE,
        trigger_type=TriggerType.EVENT,
        trigger_config={
            "event": "stock_updated"
        },
        condition_config={
            "type": "forecast_below_on_hand",
            "threshold_percent": 30
        },
        action_config={
            "type": "create_alert"
        },
        success_count=0,
        failure_count=0,
        total_runs=0
    )
    
    # Initialize default email template
    email_templates_db["qualified_email"] = EmailTemplate(
        workflow_id="qualified_email",
        from_email="aimanzohra02@gmail.com",
        subject="Welcome to ZettaSynk - Next Steps",
        body="""Dear {lead_name},

Thank you for your interest in ZettaSynk!

We're excited to inform you that your inquiry has been qualified and we'd like to discuss how our platform can help transform your business operations.

Our team will reach out to you within 24 hours to schedule a demo and answer any questions you may have.

Best regards,
The ZettaSynk Team

---
This is an automated message from ZettaSynk Workflows System.
""",
        variables=["lead_name", "company_name"]
    )


def get_all_workflows() -> List[Workflow]:
    """Get all workflows"""
    return list(workflows_db.values())


def get_workflow(workflow_id: str) -> Optional[Workflow]:
    """Get workflow by ID"""
    return workflows_db.get(workflow_id)


def update_workflow_status(workflow_id: str, status: WorkflowStatus) -> bool:
    """Update workflow status"""
    if workflow_id in workflows_db:
        workflows_db[workflow_id].status = status
        _persist_workflow_history()
        return True
    return False


def add_log(workflow_id: str, workflow_name: str, status: LogStatus, message: str, execution_time: float, details: Optional[Dict] = None) -> WorkflowLog:
    """Add a workflow log entry"""
    global _log_id_counter
    
    log = WorkflowLog(
        id=_log_id_counter,
        workflow_id=workflow_id,
        workflow_name=workflow_name,
        status=status,
        timestamp=datetime.now(),
        message=message,
        execution_time=execution_time,
        details=details
    )
    
    logs_db.append(log)
    _log_id_counter += 1
    
    # Update workflow stats
    if workflow_id in workflows_db:
        workflow = workflows_db[workflow_id]
        workflow.last_run = log.timestamp
        workflow.total_runs += 1
        if status == LogStatus.SUCCESS:
            workflow.success_count += 1
        elif status == LogStatus.FAILED:
            workflow.failure_count += 1

    _persist_workflow_history()

    # Push to Supabase (non-blocking)
    status_str = status.value if hasattr(status, "value") else str(status)
    def _sync():
        try:
            from .supabase_sync import push_log, increment_workflow_stats
            push_log(
                workflow_id=workflow_id,
                workflow_name=workflow_name,
                status=status_str,
                message=message,
                execution_time=execution_time,
                details=details,
            )
            increment_workflow_stats(workflow_id, success=(status == LogStatus.SUCCESS))
        except Exception as e:
            logger.warning("Supabase log sync failed: %s", e)
    threading.Thread(target=_sync, daemon=True).start()

    return log


def get_logs(workflow_id: Optional[str] = None, limit: int = 100) -> List[WorkflowLog]:
    """Get workflow logs"""
    if workflow_id:
        filtered = [log for log in logs_db if log.workflow_id == workflow_id]
        return sorted(filtered, key=lambda x: x.timestamp, reverse=True)[:limit]
    return sorted(logs_db, key=lambda x: x.timestamp, reverse=True)[:limit]


def add_followup(lead_id: int, lead_name: str, follow_up_date: str, follow_up_time: str, workflow_id: str) -> FollowUp:
    """Add a follow-up entry"""
    global _followup_id_counter
    
    followup = FollowUp(
        id=_followup_id_counter,
        lead_id=lead_id,
        lead_name=lead_name,
        follow_up_date=follow_up_date,
        follow_up_time=follow_up_time,
        created_by_workflow=workflow_id,
        created_at=datetime.now(),
        completed=False
    )
    
    followups_db.append(followup)
    _followup_id_counter += 1

    _persist_workflow_history()

    # Push to Supabase (non-blocking)
    def _sync():
        try:
            from .supabase_sync import push_followup
            push_followup(
                workflow_id=workflow_id,
                lead_id=lead_id,
                lead_name=lead_name,
                follow_up_date=follow_up_date,
                follow_up_time=follow_up_time,
            )
        except Exception as e:
            logger.warning("Supabase followup sync failed: %s", e)
    threading.Thread(target=_sync, daemon=True).start()

    return followup


def get_followups() -> List[FollowUp]:
    """Get all follow-ups"""
    return sorted(followups_db, key=lambda x: x.created_at, reverse=True)


def should_emit_low_stock_workflow(product_id: int) -> bool:
    """Rate-limit low-stock workflow emissions per product."""
    last = _low_stock_emit_last.get(product_id)
    if last is None:
        return True
    elapsed = (datetime.now() - last).total_seconds()
    return elapsed >= LOW_STOCK_EMIT_COOLDOWN_SECONDS


def mark_low_stock_workflow_emitted(product_id: int) -> None:
    _low_stock_emit_last[product_id] = datetime.now()


def add_inventory_alert(
    product_id: int,
    product_name: str,
    message: str,
    workflow_id: str,
) -> InventoryAlert:
    """Append inventory alert; replace prior alert for same product (latest wins)."""
    global inventory_alerts_db, _inventory_alert_id_counter
    inventory_alerts_db = [a for a in inventory_alerts_db if a.product_id != product_id]
    alert = InventoryAlert(
        id=_inventory_alert_id_counter,
        product_id=product_id,
        product_name=product_name,
        message=message,
        workflow_id=workflow_id,
        created_at=datetime.now(),
    )
    inventory_alerts_db.insert(0, alert)
    _inventory_alert_id_counter += 1
    inventory_alerts_db[:] = inventory_alerts_db[:200]

    _persist_workflow_history()

    # Push to Supabase (non-blocking)
    def _sync():
        try:
            from .supabase_sync import push_inventory_alert
            push_inventory_alert(
                workflow_id=workflow_id,
                product_id=product_id,
                product_name=product_name,
                message=message,
            )
        except Exception as e:
            logger.warning("Supabase inventory_alert sync failed: %s", e)
    threading.Thread(target=_sync, daemon=True).start()

    return alert


def get_inventory_alerts(limit: int = 50) -> List[InventoryAlert]:
    return inventory_alerts_db[:limit]


def get_email_template(workflow_id: str) -> Optional[EmailTemplate]:
    """Get email template for workflow"""
    return email_templates_db.get(workflow_id)


def update_email_template(template: EmailTemplate) -> bool:
    """Update email template"""
    email_templates_db[template.workflow_id] = template
    _persist_workflow_history()
    return True


def _serialize_log(log: WorkflowLog) -> Dict[str, Any]:
    d = log.model_dump() if hasattr(log, "model_dump") else log.dict()
    d["status"] = log.status.value if hasattr(log.status, "value") else str(log.status)
    d["timestamp"] = log.timestamp.isoformat()
    return d


def _serialize_followup(f: FollowUp) -> Dict[str, Any]:
    d = f.model_dump() if hasattr(f, "model_dump") else f.dict()
    d["created_at"] = f.created_at.isoformat()
    return d


def _serialize_alert(a: InventoryAlert) -> Dict[str, Any]:
    d = a.model_dump() if hasattr(a, "model_dump") else a.dict()
    d["created_at"] = a.created_at.isoformat()
    return d


def _workflow_overrides() -> Dict[str, Any]:
    out: Dict[str, Any] = {}
    for wid, w in workflows_db.items():
        lr = w.last_run.isoformat() if w.last_run else None
        st = w.status.value if hasattr(w.status, "value") else str(w.status)
        ct = w.category.value if hasattr(w.category, "value") else str(w.category)
        tt = w.trigger_type.value if hasattr(w.trigger_type, "value") else str(w.trigger_type)
        out[wid] = {
            "status": st,
            "category": ct,
            "trigger_type": tt,
            "success_count": w.success_count,
            "failure_count": w.failure_count,
            "total_runs": w.total_runs,
            "last_run": lr,
        }
    return out


def _build_snapshot() -> Dict[str, Any]:
    global _log_id_counter, _followup_id_counter, _inventory_alert_id_counter
    logs_sorted = sorted(logs_db, key=lambda x: x.timestamp)
    logs_serialized = [_serialize_log(x) for x in logs_sorted]

    return {
        "version": 1,
        "log_id_counter": _log_id_counter,
        "followup_id_counter": _followup_id_counter,
        "inventory_alert_id_counter": _inventory_alert_id_counter,
        "workflow_overrides": _workflow_overrides(),
        "logs": logs_serialized,
        "followups": [_serialize_followup(f) for f in followups_db],
        "inventory_alerts": [_serialize_alert(a) for a in inventory_alerts_db],
        "email_templates": {
            k: (v.model_dump() if hasattr(v, "model_dump") else v.dict())
            for k, v in email_templates_db.items()
        },
        "low_stock_cooldown": {
            str(pid): ts.isoformat() for pid, ts in _low_stock_emit_last.items()
        },
    }


def _persist_workflow_history() -> None:
    try:
        _wf_persist.save_snapshot(_build_snapshot())
    except Exception as e:
        logger.warning("Workflow history persist failed: %s", e)


def _restore_workflow_history() -> None:
    global logs_db, _log_id_counter, followups_db, _followup_id_counter
    global inventory_alerts_db, _inventory_alert_id_counter, _low_stock_emit_last, email_templates_db

    raw = _wf_persist.load_snapshot()
    if not raw or int(raw.get("version", 0)) != 1:
        return

    for wid, o in (raw.get("workflow_overrides") or {}).items():
        if wid not in workflows_db:
            continue
        w = workflows_db[wid]
        try:
            if o.get("status"):
                w.status = WorkflowStatus(str(o["status"]))
            if "success_count" in o:
                w.success_count = int(o["success_count"])
            if "failure_count" in o:
                w.failure_count = int(o["failure_count"])
            if "total_runs" in o:
                w.total_runs = int(o["total_runs"])
            if "last_run" in o:
                lr = o.get("last_run")
                if lr:
                    w.last_run = datetime.fromisoformat(str(lr).replace("Z", "+00:00"))
                else:
                    w.last_run = None
        except Exception as e:
            logger.warning("Skip bad workflow override %s: %s", wid, e)

    new_logs: List[WorkflowLog] = []
    for d in raw.get("logs") or []:
        try:
            ts = d.get("timestamp")
            if isinstance(ts, str):
                log_ts = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            else:
                log_ts = datetime.now()
            new_logs.append(
                WorkflowLog(
                    id=int(d["id"]),
                    workflow_id=str(d["workflow_id"]),
                    workflow_name=str(d.get("workflow_name", "")),
                    status=LogStatus(str(d["status"])),
                    timestamp=log_ts,
                    message=str(d.get("message", "")),
                    execution_time=float(d.get("execution_time", 0)),
                    details=d.get("details"),
                )
            )
        except Exception as e:
            logger.warning("Skip bad log row: %s", e)
    logs_db[:] = new_logs
    max_log_id = max((x.id for x in logs_db), default=0)
    _log_id_counter = max(max_log_id + 1, int(raw.get("log_id_counter") or 1))

    new_fu: List[FollowUp] = []
    for d in raw.get("followups") or []:
        try:
            ca = d.get("created_at")
            cat = datetime.fromisoformat(str(ca).replace("Z", "+00:00")) if ca else datetime.now()
            new_fu.append(
                FollowUp(
                    id=int(d["id"]),
                    lead_id=int(d["lead_id"]),
                    lead_name=str(d.get("lead_name", "")),
                    follow_up_date=str(d.get("follow_up_date", "")),
                    follow_up_time=str(d.get("follow_up_time", "")),
                    created_by_workflow=str(d.get("created_by_workflow", "")),
                    created_at=cat,
                    completed=bool(d.get("completed", False)),
                )
            )
        except Exception as e:
            logger.warning("Skip bad followup: %s", e)
    followups_db[:] = new_fu
    max_fu = max((x.id for x in followups_db), default=0)
    _followup_id_counter = max(max_fu + 1, int(raw.get("followup_id_counter") or 1))

    new_al: List[InventoryAlert] = []
    for d in raw.get("inventory_alerts") or []:
        try:
            ca = d.get("created_at")
            cat = datetime.fromisoformat(str(ca).replace("Z", "+00:00")) if ca else datetime.now()
            new_al.append(
                InventoryAlert(
                    id=int(d["id"]),
                    product_id=int(d["product_id"]),
                    product_name=str(d.get("product_name", "")),
                    message=str(d.get("message", "")),
                    workflow_id=str(d.get("workflow_id", "")),
                    created_at=cat,
                )
            )
        except Exception as e:
            logger.warning("Skip bad inventory alert: %s", e)
    inventory_alerts_db[:] = new_al
    max_al = max((x.id for x in inventory_alerts_db), default=0)
    _inventory_alert_id_counter = max(max_al + 1, int(raw.get("inventory_alert_id_counter") or 1))

    for wf_id, td in (raw.get("email_templates") or {}).items():
        try:
            email_templates_db[wf_id] = EmailTemplate(**td)
        except Exception as e:
            logger.warning("Skip bad email template %s: %s", wf_id, e)

    _low_stock_emit_last.clear()
    for pid_s, iso in (raw.get("low_stock_cooldown") or {}).items():
        try:
            _low_stock_emit_last[int(pid_s)] = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
        except Exception:
            pass

    logger.info("Restored workflow history from %s (%s logs)", _wf_persist.DATA_FILE, len(logs_db))


# Initialize on module load
init_default_workflows()
_restore_workflow_history()
