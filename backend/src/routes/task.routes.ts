import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();
const taskController = new TaskController();

// IMPORTANT: Protect all task endpoints natively using the JWT middleware
router.use(authenticate);

// List tasks (with formatting mappings: pagination, searching, filtering)
router.get('/', (req, res) => taskController.getList(req, res));

// Create Task
router.post('/', (req, res) => taskController.create(req, res));

// Get Single Task
router.get('/:id', (req, res) => taskController.getOne(req, res));

// Fully Update Task
router.patch('/:id', (req, res) => taskController.update(req, res));

// Delete Task
router.delete('/:id', (req, res) => taskController.delete(req, res));

// Toggle task (pending <-> completed)
router.patch('/:id/toggle', (req, res) => taskController.toggle(req, res));

export default router;
