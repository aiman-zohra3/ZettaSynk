"""Workflow Models"""
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime
from enum import Enum


class WorkflowStatus(str, Enum):
    ACTIVE = "active"
    PAUSED = "paused"
    ERROR = "error"


class WorkflowCategory(str, Enum):
    INVENTORY = "Inventory"
    CRM = "CRM"
    SALES = "Sales"
    GENERAL = "General"


class TriggerType(str, Enum):
    EVENT = "event"
    SCHEDULED = "scheduled"
    MANUAL = "manual"


class LogStatus(str, Enum):
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    RUNNING = "RUNNING"


class WorkflowLog(BaseModel):
    id: int
    workflow_id: str
    workflow_name: str
    status: LogStatus
    timestamp: datetime
    message: str
    execution_time: float  # in seconds
    details: Optional[Dict[str, Any]] = None


class Workflow(BaseModel):
    id: str
    name: str
    description: str
    category: WorkflowCategory
    status: WorkflowStatus
    trigger_type: TriggerType
    trigger_config: Dict[str, Any]
    condition_config: Optional[Dict[str, Any]] = None
    action_config: Dict[str, Any]
    last_run: Optional[datetime] = None
    success_count: int = 0
    failure_count: int = 0
    total_runs: int = 0
    
    @property
    def success_rate(self) -> float:
        if self.total_runs == 0:
            return 0.0
        return (self.success_count / self.total_runs) * 100


class EmailTemplate(BaseModel):
    workflow_id: str
    from_email: str
    subject: str
    body: str
    variables: Optional[List[str]] = []


class FollowUp(BaseModel):
    id: int
    lead_id: int
    lead_name: str
    follow_up_date: str
    follow_up_time: str
    created_by_workflow: str
    created_at: datetime
    completed: bool = False


class InventoryAlert(BaseModel):
    id: int
    product_id: int
    product_name: str
    message: str
    workflow_id: str
    created_at: datetime
