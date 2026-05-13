"""HR API Endpoints - Direct Odoo HR Access"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Any
import logging

from app.services.odoo_service import get_odoo_service
from app.services.cache import get_cache, set_cache, invalidate_module

router = APIRouter()
logger = logging.getLogger(__name__)

# ─── Field definitions ────────────────────────────────────────────────────────

EMPLOYEE_FIELDS = [
    'name', 'job_title', 'job_id', 'department_id', 'parent_id', 'coach_id',
    'work_email', 'work_phone', 'mobile_phone', 'work_location_id',
    'marital', 'birthday', 'sex', 'country_id',
    'study_field', 'certificate',
    'identification_id', 'passport_id',
    'emergency_contact', 'emergency_phone',
    'category_ids', 'active',
    'company_id', 'resource_calendar_id',
    'departure_date', 'departure_reason_id',
    'child_count', 'child_all_count',
    'image_128',
]

DEPARTMENT_FIELDS = [
    'name', 'complete_name', 'manager_id', 'parent_id',
    'total_employee', 'child_ids', 'company_id', 'color',
]

JOB_FIELDS = [
    'name', 'department_id', 'no_of_recruitment', 'expected_employees',
    'no_of_employee', 'description', 'requirements',
    'company_id',
]

SKILL_TYPE_FIELDS = [
    'name', 'skill_ids', 'skill_level_ids',
]

SKILL_FIELDS = [
    'name', 'skill_type_id', 'sequence',
]

SKILL_LEVEL_FIELDS = [
    'name', 'skill_type_id', 'level_progress', 'default_level',
]

EMPLOYEE_SKILL_FIELDS = [
    'employee_id', 'skill_type_id', 'skill_id', 'skill_level_id', 'level_progress',
]

WORK_LOCATION_FIELDS = [
    'name', 'location_type', 'address_id', 'active',
]

RESUME_LINE_FIELDS = [
    'employee_id', 'name', 'date_start', 'date_end',
    'description', 'line_type_id',
]


# ─── Request models ──────────────────────────────────────────────────────────

class EmployeeCreateRequest(BaseModel):
    name: str
    job_title: Optional[str] = None
    job_id: Optional[int] = None
    department_id: Optional[int] = None
    parent_id: Optional[int] = None
    coach_id: Optional[int] = None
    work_email: Optional[str] = None
    work_phone: Optional[str] = None
    mobile_phone: Optional[str] = None
    work_location_id: Optional[int] = None
    employee_type: Optional[str] = 'employee'
    marital: Optional[str] = None
    birthday: Optional[str] = None
    sex: Optional[str] = None
    country_id: Optional[int] = None
    study_field: Optional[str] = None
    study_school: Optional[str] = None
    certificate: Optional[str] = None
    identification_id: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    image_1920: Optional[str] = None


class EmployeeUpdateRequest(BaseModel):
    name: Optional[str] = None
    job_title: Optional[str] = None
    job_id: Optional[int] = None
    department_id: Optional[int] = None
    parent_id: Optional[int] = None
    coach_id: Optional[int] = None
    work_email: Optional[str] = None
    work_phone: Optional[str] = None
    mobile_phone: Optional[str] = None
    work_location_id: Optional[int] = None
    employee_type: Optional[str] = None
    marital: Optional[str] = None
    birthday: Optional[str] = None
    sex: Optional[str] = None
    country_id: Optional[int] = None
    study_field: Optional[str] = None
    study_school: Optional[str] = None
    certificate: Optional[str] = None
    identification_id: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    image_1920: Optional[str] = None


class DepartmentCreateRequest(BaseModel):
    name: str
    parent_id: Optional[int] = None
    manager_id: Optional[int] = None
    note: Optional[str] = None


class DepartmentUpdateRequest(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[int] = None
    manager_id: Optional[int] = None
    note: Optional[str] = None


class JobCreateRequest(BaseModel):
    name: str
    department_id: Optional[int] = None
    no_of_recruitment: Optional[int] = 1
    description: Optional[str] = None
    requirements: Optional[str] = None
    contract_type_id: Optional[int] = None


class JobUpdateRequest(BaseModel):
    name: Optional[str] = None
    department_id: Optional[int] = None
    no_of_recruitment: Optional[int] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    contract_type_id: Optional[int] = None


class EmployeeSkillRequest(BaseModel):
    employee_id: int
    skill_type_id: int
    skill_id: int
    skill_level_id: int


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _get_client():
    odoo = get_odoo_service()
    if odoo and odoo.client:
        return odoo.client
    try:
        from app.services.odoo_connections import get_active_clients
        clients = get_active_clients()
        if clients:
            if odoo: odoo.client = clients[0]
            return clients[0]
    except Exception:
        pass
    raise HTTPException(status_code=503, detail="No Odoo connection available. Add one via Admin → Connectors.")


def _get_all_clients():
    from app.services.multi_client import get_all_clients_or_raise
    return get_all_clients_or_raise()


# ═══════════════════════════════════════════════════════════════════════════════
#  EMPLOYEES
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/employees")
def get_employees(
    search: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    employee_type: Optional[str] = Query(None),
    active: Optional[bool] = Query(True),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List employees — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        domain = [('active', '=', active)]
        if search:
            domain += ['|', '|', ('name', 'ilike', search),
                       ('job_title', 'ilike', search),
                       ('work_email', 'ilike', search)]
        if department_id:
            domain.append(('department_id', '=', department_id))
        if employee_type:
            domain.append(('employee_type', '=', employee_type))

        all_employees = []
        total = 0
        for client in all_clients:
            try:
                employees = client.search_read(
                    'hr.employee', domain,
                    fields=EMPLOYEE_FIELDS, limit=limit, offset=offset,
                    order='name ASC'
                )
                count = client.search_count('hr.employee', domain)
                all_employees.extend(employees)
                total += count
            except Exception as e:
                logger.warning("Employees fetch skipping client: %s", e)
        return {"employees": all_employees, "total": total, "returned": len(all_employees)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching employees: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/employees/{employee_id}")
def get_employee(employee_id: int):
    """Get a single employee with all details"""
    try:
        client = _get_client()
        emps = client.search_read(
            'hr.employee', [('id', '=', employee_id)],
            fields=EMPLOYEE_FIELDS + ['employee_skill_ids', 'resume_line_ids',
                                       'private_email', 'private_phone',
                                       'private_street', 'private_city',
                                       'private_state_id', 'private_zip',
                                       'private_country_id',
                                       'children', 'spouse_complete_name',
                                       'visa_no', 'visa_expire',
                                       'permit_no', 'work_permit_expiration_date',
                                       'km_home_work', 'date_start',
                                       'contract_date_start', 'contract_date_end'],
            limit=1
        )
        if not emps:
            raise HTTPException(status_code=404, detail="Employee not found")

        emp = emps[0]

        # Fetch employee skills
        if emp.get('employee_skill_ids'):
            skills = client.search_read(
                'hr.employee.skill',
                [('id', 'in', emp['employee_skill_ids'])],
                fields=EMPLOYEE_SKILL_FIELDS
            )
            emp['skills'] = skills
        else:
            emp['skills'] = []

        # Fetch resume lines
        if emp.get('resume_line_ids'):
            resumes = client.search_read(
                'hr.resume.line',
                [('id', 'in', emp['resume_line_ids'])],
                fields=RESUME_LINE_FIELDS
            )
            emp['resume_lines'] = resumes
        else:
            emp['resume_lines'] = []

        return {"employee": emp}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching employee {employee_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/employees")
def create_employee(req: EmployeeCreateRequest):
    """Create a new employee"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        emp_id = client.create('hr.employee', vals)
        created = client.search_read(
            'hr.employee', [('id', '=', emp_id)],
            fields=EMPLOYEE_FIELDS, limit=1
        )
        return {"employee": created[0] if created else {"id": emp_id}, "id": emp_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating employee: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/employees/{employee_id}")
def update_employee(employee_id: int, req: EmployeeUpdateRequest):
    """Update an employee"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write('hr.employee', [employee_id], vals)
        updated = client.search_read(
            'hr.employee', [('id', '=', employee_id)],
            fields=EMPLOYEE_FIELDS, limit=1
        )
        return {"employee": updated[0] if updated else {"id": employee_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating employee {employee_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/employees/{employee_id}")
def archive_employee(employee_id: int):
    """Archive (soft-delete) an employee"""
    try:
        client = _get_client()
        client.write('hr.employee', [employee_id], {'active': False})
        return {"success": True, "message": f"Employee {employee_id} archived"}
    except Exception as e:
        logger.error(f"Error archiving employee {employee_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  DEPARTMENTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/departments")
def get_departments(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List departments — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        domain = []
        if search:
            domain.append(('name', 'ilike', search))

        all_depts = []
        total = 0
        for client in all_clients:
            try:
                depts = client.search_read(
                    'hr.department', domain,
                    fields=DEPARTMENT_FIELDS, limit=limit, offset=offset,
                    order='name ASC'
                )
                count = client.search_count('hr.department', domain)
                all_depts.extend(depts)
                total += count
            except Exception as e:
                logger.warning("Departments fetch skipping client: %s", e)
        return {"departments": all_depts, "total": total, "returned": len(all_depts)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching departments: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/departments")
def create_department(req: DepartmentCreateRequest):
    """Create a department"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        dept_id = client.create('hr.department', vals)
        created = client.search_read(
            'hr.department', [('id', '=', dept_id)],
            fields=DEPARTMENT_FIELDS, limit=1
        )
        return {"department": created[0] if created else {"id": dept_id}, "id": dept_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating department: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/departments/{dept_id}")
def update_department(dept_id: int, req: DepartmentUpdateRequest):
    """Update a department"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write('hr.department', [dept_id], vals)
        updated = client.search_read(
            'hr.department', [('id', '=', dept_id)],
            fields=DEPARTMENT_FIELDS, limit=1
        )
        return {"department": updated[0] if updated else {"id": dept_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating department {dept_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/departments/{dept_id}")
def archive_department(dept_id: int):
    """Archive a department"""
    try:
        client = _get_client()
        client.write('hr.department', [dept_id], {'active': False})
        return {"success": True, "message": f"Department {dept_id} archived"}
    except Exception as e:
        logger.error(f"Error archiving department {dept_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  JOB POSITIONS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/jobs")
def get_jobs(
    search: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List job positions — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        domain = []
        if search:
            domain.append(('name', 'ilike', search))
        if department_id:
            domain.append(('department_id', '=', department_id))

        all_jobs = []
        total = 0
        for client in all_clients:
            try:
                jobs = client.search_read(
                    'hr.job', domain,
                    fields=JOB_FIELDS, limit=limit, offset=offset,
                    order='name ASC'
                )
                count = client.search_count('hr.job', domain)
                all_jobs.extend(jobs)
                total += count
            except Exception as e:
                logger.warning("Jobs fetch skipping client: %s", e)
        return {"jobs": all_jobs, "total": total, "returned": len(all_jobs)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching jobs: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/jobs")
def create_job(req: JobCreateRequest):
    """Create a job position"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        job_id = client.create('hr.job', vals)
        created = client.search_read(
            'hr.job', [('id', '=', job_id)],
            fields=JOB_FIELDS, limit=1
        )
        return {"job": created[0] if created else {"id": job_id}, "id": job_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating job: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/jobs/{job_id}")
def update_job(job_id: int, req: JobUpdateRequest):
    """Update a job position"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write('hr.job', [job_id], vals)
        updated = client.search_read(
            'hr.job', [('id', '=', job_id)],
            fields=JOB_FIELDS, limit=1
        )
        return {"job": updated[0] if updated else {"id": job_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating job {job_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/jobs/{job_id}")
def archive_job(job_id: int):
    """Archive a job position"""
    try:
        client = _get_client()
        client.write('hr.job', [job_id], {'active': False})
        return {"success": True, "message": f"Job position {job_id} archived"}
    except Exception as e:
        logger.error(f"Error archiving job {job_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  SKILLS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/skills")
def get_skills():
    """Get all skill types with their skills and levels — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        all_skill_types = []
        seen_ids = set()

        for client in all_clients:
            try:
                skill_types = client.search_read(
                    'hr.skill.type', [],
                    fields=SKILL_TYPE_FIELDS, order='name ASC'
                )
                for st in skill_types:
                    if st['id'] not in seen_ids:
                        seen_ids.add(st['id'])
                        # Get skills under this type
                        skills = client.search_read(
                            'hr.skill', [('skill_type_id', '=', st['id'])],
                            fields=SKILL_FIELDS, order='sequence ASC, name ASC'
                        )
                        # Get levels under this type
                        levels = client.search_read(
                            'hr.skill.level', [('skill_type_id', '=', st['id'])],
                            fields=SKILL_LEVEL_FIELDS, order='level_progress ASC'
                        )
                        all_skill_types.append({
                            'id': st['id'],
                            'name': st['name'],
                            'skills': skills,
                            'levels': levels,
                        })
            except Exception as e:
                logger.warning("Skills fetch skipping client: %s", e)

        return {"skill_types": all_skill_types}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching skills: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/employee-skills")
def get_employee_skills(employee_id: Optional[int] = Query(None)):
    """Get employee skills, optionally filtered by employee — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        all_skills = []
        for client in all_clients:
            try:
                domain = []
                if employee_id:
                    domain.append(('employee_id', '=', employee_id))
                skills = client.search_read(
                    'hr.employee.skill', domain,
                    fields=EMPLOYEE_SKILL_FIELDS,
                    order='skill_type_id ASC'
                )
                all_skills.extend(skills)
            except Exception as e:
                logger.warning("Employee skills fetch skipping client: %s", e)
        return {"employee_skills": all_skills, "total": len(all_skills)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching employee skills: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/employee-skills")
def add_employee_skill(req: EmployeeSkillRequest):
    """Add a skill to an employee"""
    try:
        client = _get_client()
        vals = req.model_dump()
        skill_id = client.create('hr.employee.skill', vals)
        return {"id": skill_id, "success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding employee skill: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/employee-skills/{skill_id}")
def remove_employee_skill(skill_id: int):
    """Remove a skill from an employee"""
    try:
        client = _get_client()
        client.unlink('hr.employee.skill', [skill_id])
        return {"success": True, "message": f"Employee skill {skill_id} removed"}
    except Exception as e:
        logger.error(f"Error removing employee skill {skill_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  WORK LOCATIONS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/work-locations")
def get_work_locations():
    """Get all work locations"""
    try:
        client = _get_client()
        locs = client.search_read(
            'hr.work.location', [],
            fields=WORK_LOCATION_FIELDS, order='name ASC'
        )
        return {"work_locations": locs}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching work locations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  STATS & REPORTING
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/stats")
def get_hr_stats():
    """Get HR dashboard stats — aggregated across all connections."""
    cache_key = "zettasynk:hr:stats"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()

        total_active = 0
        total_archived = 0
        total_depts = 0
        total_jobs = 0
        total_recruiting = 0
        total_skills = 0
        dept_breakdown = []
        gender_counts = {}
        marital_counts = {}
        edu_counts = {}
        skill_type_breakdown = []

        for client in all_clients:
            try:
                total_active += client.search_count('hr.employee', [('active', '=', True)])
                total_archived += client.search_count('hr.employee', [('active', '=', False)])
                total_depts += client.search_count('hr.department', [])
                total_jobs += client.search_count('hr.job', [])

                jobs = client.search_read('hr.job', [], fields=['no_of_recruitment'])
                for j in jobs:
                    total_recruiting += j.get('no_of_recruitment', 0)

                depts = client.search_read('hr.department', [], fields=['name', 'total_employee', 'color'])
                dept_breakdown.extend([
                    {'name': d['name'], 'count': d['total_employee'], 'id': d['id']}
                    for d in depts
                ])

                employees_all = client.search_read(
                    'hr.employee', [('active', '=', True)],
                    fields=['sex', 'marital', 'certificate']
                )
                for e in employees_all:
                    g = e.get('sex') or 'other'
                    gender_counts[g] = gender_counts.get(g, 0) + 1
                    m = e.get('marital') or 'unknown'
                    marital_counts[m] = marital_counts.get(m, 0) + 1
                    c = e.get('certificate') or 'other'
                    edu_counts[c] = edu_counts.get(c, 0) + 1

                total_skills += client.search_count('hr.employee.skill', [])
                skill_types = client.search_read('hr.skill.type', [], fields=['name', 'skill_ids'])
                skill_type_breakdown.extend([
                    {'name': st['name'], 'count': len(st.get('skill_ids', [])), 'id': st['id']}
                    for st in skill_types
                ])
            except Exception as e:
                logger.warning("HR stats skipping client: %s", e)

        result = {
            "total_employees": total_active,
            "archived_employees": total_archived,
            "total_departments": total_depts,
            "total_jobs": total_jobs,
            "total_open_positions": total_recruiting,
            "total_skills_assigned": total_skills,
            "department_breakdown": dept_breakdown,
            "gender_breakdown": gender_counts,
            "marital_breakdown": marital_counts,
            "education_breakdown": edu_counts,
            "skill_type_breakdown": skill_type_breakdown,
        }
        set_cache(cache_key, result, ttl=600)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching HR stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  LOOKUPS  (for dropdowns)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/lookups")
def get_lookups():
    """Get dropdown data: departments, jobs, work locations, skill types, countries — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        all_departments = []
        all_jobs = []
        all_work_locations = []
        all_contract_types = []
        all_managers = []
        seen_depts = set()
        seen_jobs = set()
        seen_locations = set()
        seen_contract = set()
        seen_managers = set()

        for client in all_clients:
            try:
                depts = client.search_read('hr.department', [], fields=['name'], order='name ASC')
                for d in depts:
                    if d['id'] not in seen_depts:
                        seen_depts.add(d['id'])
                        all_departments.append(d)

                jobs = client.search_read('hr.job', [], fields=['name', 'department_id'], order='name ASC')
                for j in jobs:
                    if j['id'] not in seen_jobs:
                        seen_jobs.add(j['id'])
                        all_jobs.append(j)

                locations = client.search_read('hr.work.location', [], fields=['name', 'location_type'], order='name ASC')
                for loc in locations:
                    if loc['id'] not in seen_locations:
                        seen_locations.add(loc['id'])
                        all_work_locations.append(loc)

                contracts = client.search_read('hr.contract.type', [], fields=['name'], order='name ASC')
                for c in contracts:
                    if c['id'] not in seen_contract:
                        seen_contract.add(c['id'])
                        all_contract_types.append(c)

                managers = client.search_read('hr.employee', [('active', '=', True)], fields=['name', 'job_title'], order='name ASC')
                for m in managers:
                    if m['id'] not in seen_managers:
                        seen_managers.add(m['id'])
                        all_managers.append(m)
            except Exception as e:
                logger.warning("Lookups fetch skipping client: %s", e)

        return {
            "departments": all_departments,
            "jobs": all_jobs,
            "work_locations": all_work_locations,
            "contract_types": all_contract_types,
            "managers": all_managers,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching lookups: {e}")
        raise HTTPException(status_code=500, detail=str(e))
