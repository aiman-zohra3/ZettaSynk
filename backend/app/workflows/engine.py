"""Workflow Engine - Handles trigger detection and execution"""
import time
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
from .models import WorkflowStatus, LogStatus
from .storage import (
    get_workflow, add_log, add_followup,
    get_email_template, workflows_db,
    add_inventory_alert, mark_low_stock_workflow_emitted,
)
from .email_service import get_email_service

logger = logging.getLogger(__name__)


class WorkflowEngine:
    """Workflow execution engine"""
    
    def __init__(self):
        self.email_service = get_email_service()
    
    def trigger_event(self, event_name: str, event_data: Dict[str, Any]) -> None:
        """
        Trigger workflows based on an event
        
        Args:
            event_name: Name of the event (e.g., 'lead_created', 'lead_stage_changed')
            event_data: Data associated with the event
        """
        logger.info(f"Event triggered: {event_name} with data: {event_data}")
        
        # Find workflows that match this event
        for workflow_id, workflow in workflows_db.items():
            if workflow.status != WorkflowStatus.ACTIVE:
                continue
            
            # Check if workflow is triggered by this event
            if self._should_trigger(workflow, event_name, event_data):
                logger.info(f"Triggering workflow: {workflow.name}")
                self.execute_workflow(workflow_id, event_data)
    
    def _should_trigger(self, workflow, event_name: str, event_data: Dict[str, Any]) -> bool:
        """Check if workflow should be triggered"""
        trigger_config = workflow.trigger_config

        if "event" in trigger_config:
            if trigger_config["event"] != event_name:
                return False

        if "events" in trigger_config:
            if event_name not in trigger_config["events"]:
                return False

        if "target_stage" in trigger_config:
            new_stage = (event_data.get("new_stage") or event_data.get("stage") or "")
            if str(new_stage).lower() != str(trigger_config["target_stage"]).lower():
                return False

        if "stages" in trigger_config:
            new_stage = event_data.get("new_stage") or event_data.get("stage")
            if not new_stage:
                return False
            allowed = [str(s).lower() for s in trigger_config["stages"]]
            if str(new_stage).lower() not in allowed:
                return False

        return True
    
    def execute_workflow(self, workflow_id: str, event_data: Dict[str, Any]) -> bool:
        """
        Execute a workflow
        
        Args:
            workflow_id: ID of the workflow to execute
            event_data: Data from the triggering event
        
        Returns:
            bool: True if successful, False otherwise
        """
        start_time = time.time()
        workflow = get_workflow(workflow_id)
        
        if not workflow:
            logger.error(f"Workflow not found: {workflow_id}")
            return False
        
        try:
            # Check condition if exists
            if workflow.condition_config:
                if not self._evaluate_condition(workflow.condition_config, event_data):
                    logger.info(f"Workflow {workflow.name} condition not met")
                    return False
            
            # Execute action
            action_result = self._execute_action(workflow.action_config, event_data, workflow_id)
            
            execution_time = time.time() - start_time
            
            if action_result:
                add_log(
                    workflow_id=workflow_id,
                    workflow_name=workflow.name,
                    status=LogStatus.SUCCESS,
                    message=f"Workflow executed successfully",
                    execution_time=execution_time,
                    details=event_data
                )
                return True
            else:
                add_log(
                    workflow_id=workflow_id,
                    workflow_name=workflow.name,
                    status=LogStatus.FAILED,
                    message=f"Action execution failed",
                    execution_time=execution_time,
                    details=event_data
                )
                return False
                
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error(f"Error executing workflow {workflow.name}: {e}")
            add_log(
                workflow_id=workflow_id,
                workflow_name=workflow.name,
                status=LogStatus.FAILED,
                message=f"Error: {str(e)}",
                execution_time=execution_time,
                details=event_data
            )
            return False
    
    def _evaluate_condition(self, condition_config: Dict[str, Any], event_data: Dict[str, Any]) -> bool:
        """Evaluate workflow condition"""
        condition_type = condition_config.get("type")
        threshold_percent = float(condition_config.get("threshold_percent", 30))

        if condition_type in ("forecast_below_on_hand", "stock_threshold"):
            on_hand = float(
                event_data.get("on_hand")
                or event_data.get("qty_available")
                or 0
            )
            forecasted = float(
                event_data.get("forecasted_demand")
                or event_data.get("virtual_available")
                or event_data.get("forecasted")
                or 0
            )
            # Forecasted (e.g. Odoo virtual_available) is at least threshold% below on hand → shortfall risk
            if on_hand <= 0:
                return forecasted < 0
            return forecasted < on_hand * (1.0 - threshold_percent / 100.0)

        return True
    
    def _execute_action(self, action_config: Dict[str, Any], event_data: Dict[str, Any], workflow_id: str) -> bool:
        """Execute workflow action"""
        action_type = action_config.get("type")
        
        if action_type == "create_followup":
            return self._create_followup_action(action_config, event_data, workflow_id)
        
        elif action_type == "send_email":
            return self._send_email_action(action_config, event_data, workflow_id)
        
        elif action_type == "create_alert":
            return self._create_alert_action(action_config, event_data, workflow_id)
        
        else:
            logger.warning(f"Unknown action type: {action_type}")
            return False
    
    def _create_followup_action(self, action_config: Dict[str, Any], event_data: Dict[str, Any], workflow_id: str) -> bool:
        """Create a follow-up reminder"""
        try:
            lead_id = event_data.get("lead_id")
            lead_name = event_data.get("lead_name", f"Lead #{lead_id}")
            
            # Calculate follow-up time
            delay_hours = action_config.get("delay_hours", 24)
            followup_datetime = datetime.now() + timedelta(hours=delay_hours)
            
            followup_date = followup_datetime.strftime("%Y-%m-%d")
            followup_time = followup_datetime.strftime("%H:%M")
            
            # Create follow-up entry
            add_followup(
                lead_id=lead_id,
                lead_name=lead_name,
                follow_up_date=followup_date,
                follow_up_time=followup_time,
                workflow_id=workflow_id
            )
            
            logger.info(f"Follow-up created for lead {lead_name} at {followup_date} {followup_time}")
            return True
            
        except Exception as e:
            logger.error(f"Error creating follow-up: {e}")
            return False
    
    def _send_email_action(self, action_config: Dict[str, Any], event_data: Dict[str, Any], workflow_id: str) -> bool:
        """Send email action"""
        try:
            template_id = action_config.get("template_id")
            template = get_email_template(template_id)
            
            if not template:
                logger.error(f"Email template not found: {template_id}")
                return False
            
            to_email = (event_data.get("email") or event_data.get("email_from") or "").strip()
            if not to_email:
                logger.error("No lead email in event data; cannot send qualified email")
                return False

            variables = {
                "lead_name": event_data.get("lead_name", "Valued Customer"),
                "company_name": event_data.get("company_name", ""),
            }

            from_addr = (template.from_email or "").strip() or None
            success = self.email_service.send_email(
                to_email=to_email,
                subject=template.subject,
                body=template.body,
                variables=variables,
                from_address=from_addr,
            )
            
            if success:
                logger.info(f"Email sent to {to_email}")
            else:
                logger.error(f"Failed to send email to {to_email}")
            
            return success
            
        except Exception as e:
            logger.error(f"Error sending email: {e}")
            return False
    
    def _create_alert_action(self, action_config: Dict[str, Any], event_data: Dict[str, Any], workflow_id: str) -> bool:
        """Create inventory alert for dashboard"""
        try:
            product_name = event_data.get("product_name", "Unknown Product")
            product_id = int(event_data.get("product_id") or 0)
            if product_id <= 0:
                logger.error("create_alert: missing product_id")
                return False

            message = f"{product_name} is less in stock"

            add_inventory_alert(
                product_id=product_id,
                product_name=product_name,
                message=message,
                workflow_id=workflow_id,
            )
            mark_low_stock_workflow_emitted(product_id)
            logger.warning("INVENTORY ALERT: %s", message)
            return True

        except Exception as e:
            logger.error(f"Error creating alert: {e}")
            return False


# Singleton instance
_workflow_engine = None


def get_workflow_engine() -> WorkflowEngine:
    """Get workflow engine instance"""
    global _workflow_engine
    if _workflow_engine is None:
        _workflow_engine = WorkflowEngine()
    return _workflow_engine
