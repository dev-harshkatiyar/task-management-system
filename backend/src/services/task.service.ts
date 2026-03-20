import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export class TaskService {
  async createTask(userId: string, data: { title: string; description?: string; status?: string }) {
    return prisma.task.create({
      data: {
        ...data,
        userId,
      },
    });
  }

  async getTasks(userId: string, query: { page?: string, limit?: string, search?: string, status?: string }) {
    const page = parseInt(query.page || '1', 10);
    const limit = parseInt(query.limit || '10', 10);
    const skip = (page - 1) * limit;

    const where: Prisma.TaskWhereInput = { userId };
    
    // Filter by exact status if provided
    if (query.status) {
      where.status = query.status;
    }
    
    // Search by title (case-insensitive) if provided
    if (query.search) {
      where.title = { contains: query.search, mode: 'insensitive' };
    }

    const [tasks, totalTasks] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }, // Newest first
      }),
      prisma.task.count({ where })
    ]);

    return {
      data: tasks,
      meta: {
        total: totalTasks,
        page,
        limit,
        totalPages: Math.ceil(totalTasks / limit),
      }
    };
  }

  async getTaskById(userId: string, id: string) {
    const task = await prisma.task.findUnique({ where: { id } });
    
    // Ensure the task exists AND belongs to the user requesting it
    if (!task || task.userId !== userId) {
      throw new Error('Task not found');
    }
    return task;
  }

  async updateTask(userId: string, id: string, data: any) {
    // Validate existence and ownership first
    await this.getTaskById(userId, id); 

    return prisma.task.update({
      where: { id },
      data,
    });
  }

  async deleteTask(userId: string, id: string) {
    // Validate existence and ownership first
    await this.getTaskById(userId, id); 

    await prisma.task.delete({
      where: { id },
    });
  }

  async toggleTaskStatus(userId: string, id: string) {
    const task = await this.getTaskById(userId, id);
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    
    return prisma.task.update({
      where: { id },
      data: { status: newStatus },
    });
  }
}
