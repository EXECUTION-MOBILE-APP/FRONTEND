// Mirrors the backend's fixed lists (Backend/src/config.js) so the mobile forms use the
// exact same options as the web portal. Kept in one place for consistency.
export const PROJECT_STATUSES = ['Not Started', 'Work In Progress', 'On Hold', 'Material Pending', 'Completed', 'Delayed'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const MATERIAL_STATUSES = ['Required', 'Ordered', 'Delivered'];
export const WORK_ACTIVITIES = [
  'Site Surveying', 'Site Marking', 'Soil Excavation', 'Foundation Work', 'Flooring Work',
  'Fabrication Work', 'Painting', 'Erection Work', 'Sheet Measurement', 'Sheet Installation',
];
export const MATERIAL_CATEGORIES = ['Sheet Material', 'Steel Material', 'Civil Material'];
export const TASK_STATUSES = ['To Do', 'In Progress', 'Done'];
