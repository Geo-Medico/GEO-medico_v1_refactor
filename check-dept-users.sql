SELECT du.id, du.email, du.department_id, du.name, du.role, du.is_active, d.name AS dept_name
FROM department_users du
LEFT JOIN departments d ON d.id = du.department_id
ORDER BY du.id;
