"""
HR MCP Tool Definitions & Executor
Covers: Employees, Departments, Job Positions, Skills, Stats
Odoo models: hr.employee, hr.department, hr.job, hr.employee.skill
"""

import logging
import sys

logger = logging.getLogger("agent.tools.hr")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [HR-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False


# ─── Field Lists ──────────────────────────────────────────────────────────────

EMPLOYEE_FIELDS = [
    'name', 'job_title', 'job_id', 'department_id', 'parent_id',
    'work_email', 'work_phone', 'mobile_phone', 'work_location_id',
    'employee_type', 'marital', 'birthday', 'sex', 'country_id',
    'study_field', 'study_school', 'certificate',
    'emergency_contact', 'emergency_phone',
    'active', 'child_count',
]

DEPARTMENT_FIELDS = [
    'name', 'complete_name', 'manager_id', 'parent_id',
    'total_employee', 'company_id',
]

JOB_FIELDS = [
    'name', 'department_id', 'no_of_recruitment',
    'expected_employees', 'no_of_employee',
]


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
                        "description": "Search by employee name, job title, or email"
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
            "name": "hr_get_jobs",
            "description": (
                "Get job positions and recruitment info. "
                "Use when the user asks about open positions, hiring, or job roles."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by job position name"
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
                "Get HR statistics: total employees, departments, job positions, "
                "open positions, skills assigned, gender and department breakdowns."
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
            "name": "hr_get_employee_skills",
            "description": (
                "Get skills assigned to employees. "
                "Use when the user asks about employee skills, competencies, or expertise."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "employee_name": {
                        "type": "string",
                        "description": "Filter by employee name"
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_create_employee",
            "description": (
                "Create a new employee in Odoo HR. "
                "Use when the user wants to add a new employee or staff member."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {
                        "type": "string",
                        "description": "Employee full name"
                    },
                    "job_title": {
                        "type": "string",
                        "description": "Job title"
                    },
                    "department_id": {
                        "type": "integer",
                        "description": "Department ID"
                    },
                    "work_email": {
                        "type": "string",
                        "description": "Work email address"
                    },
                    "work_phone": {
                        "type": "string",
                        "description": "Work phone number"
                    },
                    "employee_type": {
                        "type": "string",
                        "description": "Employee type: employee, intern, student, freelance",
                        "default": "employee"
                    }
                },
                "required": ["name"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "hr_update_employee",
            "description": (
                "Update an employee's details in Odoo HR. "
                "Use when the user wants to edit an employee's info."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "employee_id": {
                        "type": "integer",
                        "description": "The ID of the employee to update"
                    },
                    "name": {
                        "type": "string",
                        "description": "Employee name"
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
                    },
                    "mobile_phone": {
                        "type": "string",
                        "description": "Mobile phone number"
                    }
                },
                "required": ["employee_id"]
            }
        }
    },
]


# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_hr_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """Execute HR tools against Odoo."""
    logger.info(f"🏢 HR tool: {tool_name} args={arguments}")

    try:
        if tool_name == "hr_get_employees":
            return await _hr_get_employees(arguments, client)
        elif tool_name == "hr_get_departments":
            return await _hr_get_departments(client)
        elif tool_name == "hr_get_jobs":
            return await _hr_get_jobs(arguments, client)
        elif tool_name == "hr_get_stats":
            return await _hr_get_stats(client)
        elif tool_name == "hr_get_employee_skills":
            return await _hr_get_employee_skills(arguments, client)
        elif tool_name == "hr_create_employee":
            return await _hr_create_employee(arguments, client)
        elif tool_name == "hr_update_employee":
            return await _hr_update_employee(arguments, client)
        else:
            return {"error": f"Unknown HR tool: {tool_name}"}
    except Exception as e:
        logger.error(f"❌ HR tool error: {e}")
        return {"error": str(e)}


# ─── Tool Implementations ────────────────────────────────────────────────────

async def _hr_get_employees(args: dict, client) -> dict:
    domain = []
    active = args.get("active", True)
    domain.append(('active', '=', active))

    search = args.get("search")
    if search:
        domain += ['|', '|',
                   ('name', 'ilike', search),
                   ('job_title', 'ilike', search),
                   ('work_email', 'ilike', search)]

    dept = args.get("department")
    if dept:
        domain.append(('department_id.name', 'ilike', dept))

    limit = min(args.get("limit", 10), 50)

    employees = client.search_read(
        'hr.employee', domain,
        fields=EMPLOYEE_FIELDS,
        limit=limit, order='name ASC'
    )
    total = client.search_count('hr.employee', domain)

    # Clean up binary fields for LLM
    for emp in employees:
        emp.pop('image_128', None)

    return {
        "employees": employees,
        "total": total,
        "returned": len(employees),
    }


async def _hr_get_departments(client) -> dict:
    depts = client.search_read(
        'hr.department', [],
        fields=DEPARTMENT_FIELDS,
        order='name ASC'
    )
    return {
        "departments": depts,
        "total": len(depts),
    }


async def _hr_get_jobs(args: dict, client) -> dict:
    domain = []
    search = args.get("search")
    if search:
        domain.append(('name', 'ilike', search))

    jobs = client.search_read(
        'hr.job', domain,
        fields=JOB_FIELDS,
        order='name ASC'
    )
    return {
        "jobs": jobs,
        "total": len(jobs),
    }


async def _hr_get_stats(client) -> dict:
    total_active = client.search_count('hr.employee', [('active', '=', True)])
    total_archived = client.search_count('hr.employee', [('active', '=', False)])
    total_depts = client.search_count('hr.department', [])
    total_jobs = client.search_count('hr.job', [])

    # Open positions
    jobs = client.search_read('hr.job', [], fields=['no_of_recruitment'])
    total_recruiting = sum(j.get('no_of_recruitment', 0) for j in jobs)

    # Department breakdown
    depts = client.search_read(
        'hr.department', [],
        fields=['name', 'total_employee']
    )
    dept_breakdown = [
        {'name': d['name'], 'count': d['total_employee']}
        for d in depts
    ]

    # Gender breakdown
    employees = client.search_read(
        'hr.employee', [('active', '=', True)],
        fields=['sex', 'department_id']
    )
    gender_counts = {}
    for e in employees:
        g = e.get('sex') or 'unspecified'
        gender_counts[g] = gender_counts.get(g, 0) + 1

    # Skills stats
    total_skills = client.search_count('hr.employee.skill', [])

    return {
        "total_employees": total_active,
        "archived_employees": total_archived,
        "total_departments": total_depts,
        "total_jobs": total_jobs,
        "total_open_positions": total_recruiting,
        "total_skills_assigned": total_skills,
        "department_breakdown": dept_breakdown,
        "gender_breakdown": gender_counts,
    }


async def _hr_get_employee_skills(args: dict, client) -> dict:
    domain = []
    emp_name = args.get("employee_name")
    if emp_name:
        domain.append(('employee_id.name', 'ilike', emp_name))

    skills = client.search_read(
        'hr.employee.skill', domain,
        fields=['employee_id', 'skill_type_id', 'skill_id',
                'skill_level_id', 'level_progress'],
        order='employee_id ASC'
    )
    return {
        "employee_skills": skills,
        "total": len(skills),
    }


async def _hr_create_employee(args: dict, client) -> dict:
    name = args.get("name")
    if not name:
        return {"error": "Employee name is required"}

    vals = {"name": name}
    for field in ['job_title', 'department_id', 'work_email',
                  'work_phone', 'employee_type', 'mobile_phone']:
        if args.get(field):
            vals[field] = args[field]

    emp_id = client.create_record('hr.employee', vals)
    created = client.search_read(
        'hr.employee', [('id', '=', emp_id)],
        fields=EMPLOYEE_FIELDS, limit=1
    )
    emp = created[0] if created else {"id": emp_id}
    emp.pop('image_128', None)

    return {
        "success": True,
        "employee": emp,
        "id": emp_id,
        "message": f"Employee '{name}' created successfully (ID: {emp_id})"
    }


async def _hr_update_employee(args: dict, client) -> dict:
    emp_id = args.get("employee_id")
    if not emp_id:
        return {"error": "employee_id is required"}

    vals = {}
    for field in ['name', 'job_title', 'department_id',
                  'work_phone', 'work_email', 'mobile_phone']:
        if args.get(field) is not None:
            vals[field] = args[field]

    if not vals:
        return {"error": "No fields to update"}

    client.write_record('hr.employee', [emp_id], vals)
    updated = client.search_read(
        'hr.employee', [('id', '=', emp_id)],
        fields=EMPLOYEE_FIELDS, limit=1
    )
    emp = updated[0] if updated else {"id": emp_id}
    emp.pop('image_128', None)

    return {
        "success": True,
        "employee": emp,
        "message": f"Employee {emp_id} updated successfully"
    }
