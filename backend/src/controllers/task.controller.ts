import { Request, Response } from 'express';
import { TaskService } from '../services/task.service';

const taskService = new TaskService();

export class TaskController {
  async create(req: Request, res: Response) {
    try {
      const task = await taskService.createTask(req.user!.userId, req.body);
      res.status(201).json({ success: true, data: task });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async getList(req: Request, res: Response) {
    try {
      // req.query holds the pagination, search, and filter parameters
      const result = await taskService.getTasks(req.user!.userId, req.query);
      res.status(200).json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async getOne(req: Request, res: Response) {
    try {
      const task = await taskService.getTaskById(req.user!.userId, req.params.id);
      res.status(200).json({ success: true, data: task });
    } catch (error: any) {
      // If the task does not belong to the user, they receive a generic 404
      res.status(404).json({ success: false, message: error.message });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const task = await taskService.updateTask(req.user!.userId, req.params.id, req.body);
      res.status(200).json({ success: true, data: task });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      await taskService.deleteTask(req.user!.userId, req.params.id);
      res.status(200).json({ success: true, message: 'Task deleted successfully' });
    } catch (error: any) {
      res.status(404).json({ success: false, message: error.message });
    }
  }

  async toggle(req: Request, res: Response) {
    try {
      const task = await taskService.toggleTaskStatus(req.user!.userId, req.params.id);
      res.status(200).json({ success: true, data: task });
    } catch (error: any) {
      res.status(404).json({ success: false, message: error.message });
    }
  }
}
