"""
HR MCP Tool Definitions & Executor
Covers: Employees, Departments, Leave Requests, Attendance, Payslips
Odoo models: hr.employee, hr.department, hr.leave, hr.leave.allocation,
             hr.attendance, hr.payslip

STATUS: 🚧 Not yet implemented — stubs only.
"""

import logging
import sys

logger = logging.getLogger("agent.tools.hr")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [HR-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions ─────────────────────────────────────────────────────────

HR_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "hr_get_employees",
            "description": (
                "Get employees from Odoo HR. "
                "Use when the user asks about employees, staff, team members, or headcount."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by employee name"
                    },
                    "department": {
                        "type": "string",
                        "description": "Filter by department name"
                    },
                    "active": {
                        "type": "boolean",
                        "description": "Filter active (true) or archived (false) employees",
                        "default": True
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_get_departments",
            "description": (
                "Get departments and their employee counts. "
                "Use when the user asks about departments, org structure, or teams."
            ),
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_get_leave_requests",
            "description": (
                "Get leave/time-off requests. "
                "Use when the user asks about leaves, absences, vacations, or time-off."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "state": {
                        "type": "string",
                        "description": "Filter by state: 'draft', 'confirm', 'validate', 'refuse'"
                    },
                    "employee": {
                        "type": "string",
                        "description": "Filter by employee name"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_get_stats",
            "description": (
                "Get HR statistics: total employees, departments, pending leave requests, "
                "new hires this month."
            ),
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_update_employee",
            "description": (
                "Update an employee's details in Odoo HR. "
                "Use when the user wants to edit an employee's info (job title, department, phone, etc.)."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "employee_id": {
                        "type": "integer",
                        "description": "The ID of the employee to update"
                    },
                    "job_title": {
                        "type": "string",
                        "description": "Employee job title"
                    },
                    "department_id": {
                        "type": "integer",
                        "description": "Department ID"
                    },
                    "work_phone": {
                        "type": "string",
                        "description": "Work phone number"
                    },
                    "work_email": {
                        "type": "string",
                        "description": "Work email address"
                    }
                },
                "required": ["employee_id"]
            }
        }
    },
]

# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_hr_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute HR tools.
    🚧 NOT YET IMPLEMENTED — returns a clear message until this module is built.
    """
    logger.warning(f"⚠️ HR tool '{tool_name}' called but HR module is not yet implemented")
    return {
        "error": f"HR module ('{tool_name}') is not yet implemented. Coming soon!",
        "status": "not_implemented",
        "module": "HR"
    }

    # ── Future implementation placeholder ──────────────────────────────────────
    # if tool_name == "hr_get_employees":
    #     return await _hr_get_employees(arguments, client)
    # elif tool_name == "hr_get_departments":
    #     return await _hr_get_departments(client)
    # elif tool_name == "hr_get_leave_requests":
    #     return await _hr_get_leave_requests(arguments, client)
    # elif tool_name == "hr_get_stats":
    #     return await _hr_get_stats(client)
    # elif tool_name == "hr_update_employee":
    #     return await _hr_update_employee(arguments, client)
    # else:
    #     return {"error": f"Unknown HR tool: {tool_name}"}
