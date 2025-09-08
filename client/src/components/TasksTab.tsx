import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { trpc } from '@/utils/trpc';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Calendar, 
  FileText,
  CheckSquare,

  AlertCircle,
  User,
  UserPlus
} from 'lucide-react';
import type { Task, CreateTaskInput, Customer, Lead } from '../../../server/src/schema';

export function TasksTab() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  // Separate form data type for handling string dates from input
  const [formData, setFormData] = useState<{
    title: string;
    description: string | null;
    due_date: string | null;
    status: 'pending' | 'in_progress' | 'completed';
    customer_id: number | null;
    lead_id: number | null;
  }>({
    title: '',
    description: null,
    due_date: null,
    status: 'pending',
    customer_id: null,
    lead_id: null
  });

  const loadData = useCallback(async () => {
    try {
      const [tasksData, customersData, leadsData] = await Promise.all([
        trpc.getTasks.query(),
        trpc.getCustomers.query(),
        trpc.getLeads.query()
      ]);
      
      setTasks(tasksData);
      setCustomers(customersData);
      setLeads(leadsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Prepare form data with proper date handling
      const submitData: CreateTaskInput = {
        title: formData.title,
        description: formData.description,
        due_date: formData.due_date ? new Date(formData.due_date) : null,
        status: formData.status,
        customer_id: formData.customer_id,
        lead_id: formData.lead_id
      };

      if (editingTask) {
        const response = await trpc.updateTask.mutate({
          id: editingTask.id,
          ...submitData
        });
        setTasks((prev: Task[]) => 
          prev.map(task => task.id === editingTask.id ? response : task)
        );
      } else {
        const response = await trpc.createTask.mutate(submitData);
        setTasks((prev: Task[]) => [...prev, response]);
      }
      
      setFormData({
        title: '',
        description: null,
        due_date: null,
        status: 'pending',
        customer_id: null,
        lead_id: null
      });
      setIsDialogOpen(false);
      setEditingTask(null);
    } catch (error) {
      console.error('Failed to save task:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description,
      due_date: task.due_date ? task.due_date.toISOString().split('T')[0] : null,
      status: task.status,
      customer_id: task.customer_id,
      lead_id: task.lead_id
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (taskId: number) => {
    try {
      await trpc.deleteTask.mutate({ id: taskId });
      setTasks((prev: Task[]) => prev.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: null,
      due_date: null,
      status: 'pending',
      customer_id: null,
      lead_id: null
    });
    setEditingTask(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRelatedEntity = (task: Task) => {
    if (task.customer_id) {
      const customer = customers.find(c => c.id === task.customer_id);
      return customer ? { type: 'customer', name: customer.name } : null;
    }
    if (task.lead_id) {
      const lead = leads.find(l => l.id === task.lead_id);
      return lead ? { type: 'lead', name: lead.name } : null;
    }
    return null;
  };

  const isOverdue = (task: Task) => {
    return task.due_date && 
           new Date(task.due_date) < new Date() && 
           task.status !== 'completed';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CheckSquare className="h-6 w-6" />
            Tasks
          </h2>
          <p className="text-gray-600">Manage your tasks and follow-ups</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>
                {editingTask ? 'Edit Task' : 'Add New Task'}
              </DialogTitle>
              <DialogDescription>
                {editingTask ? 'Update task information.' : 'Create a new task and assign it to a customer or lead.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Task title"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description || ''}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setFormData((prev) => ({ 
                      ...prev, 
                      description: e.target.value || null 
                    }))
                  }
                  placeholder="Task description"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={formData.due_date || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData((prev) => ({ 
                      ...prev, 
                      due_date: e.target.value || null 
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
                <Select 
                  value={formData.status || 'pending'} 
                  onValueChange={(value: 'pending' | 'in_progress' | 'completed') =>
                    setFormData((prev) => ({ ...prev, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer_id">Assign to Customer</Label>
                <Select 
                  value={formData.customer_id?.toString() || 'none'} 
                  onValueChange={(value) =>
                    setFormData((prev) => ({ 
                      ...prev, 
                      customer_id: value !== 'none' ? parseInt(value) : null,
                      lead_id: null // Clear lead when customer is selected
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a customer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No customer</SelectItem>
                    {customers.map((customer: Customer) => (
                      <SelectItem key={customer.id} value={customer.id.toString()}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead_id">Assign to Lead</Label>
                <Select 
                  value={formData.lead_id?.toString() || 'none'} 
                  onValueChange={(value) =>
                    setFormData((prev) => ({ 
                      ...prev, 
                      lead_id: value !== 'none' ? parseInt(value) : null,
                      customer_id: null // Clear customer when lead is selected
                    }))
                  }
                  disabled={!!formData.customer_id} // Disable when customer is selected
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a lead" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No lead</SelectItem>
                    {leads.map((lead: Lead) => (
                      <SelectItem key={lead.id} value={lead.id.toString()}>
                        {lead.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading} className="bg-purple-600 hover:bg-purple-700">
                  {isLoading ? 'Saving...' : editingTask ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {tasks.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <CheckSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-800 mb-2">No tasks yet</h3>
            <p className="text-gray-500 mb-4">Create your first task to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task: Task) => {
            const relatedEntity = getRelatedEntity(task);
            const overdue = isOverdue(task);
            
            return (
              <Card key={task.id} className={`hover:shadow-md transition-shadow bg-white ${
                overdue ? 'border-l-4 border-l-red-500' : ''
              }`}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        {task.title}
                        {overdue && <AlertCircle className="h-4 w-4 text-red-500" />}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge 
                          variant="secondary" 
                          className={getStatusColor(task.status)}
                        >
                          {task.status.replace('_', ' ')}
                        </Badge>
                        {overdue && (
                          <Badge variant="destructive" className="bg-red-100 text-red-800">
                            Overdue
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(task)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-800 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Task</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{task.title}"? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(task.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {task.description && (
                    <div className="flex items-start gap-2 text-sm">
                      <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
                      <p className="text-gray-600 text-xs line-clamp-3">{task.description}</p>
                    </div>
                  )}
                  {task.due_date && (
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className={`text-gray-600 ${overdue ? 'text-red-600 font-medium' : ''}`}>
                        Due: {task.due_date.toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {relatedEntity && (
                    <div className="flex items-center gap-2 text-sm">
                      {relatedEntity.type === 'customer' ? (
                        <User className="h-4 w-4 text-blue-400" />
                      ) : (
                        <UserPlus className="h-4 w-4 text-green-400" />
                      )}
                      <span className="text-gray-600">
                        {relatedEntity.type === 'customer' ? 'Customer: ' : 'Lead: '}
                        {relatedEntity.name}
                      </span>
                    </div>
                  )}
                  <div className="text-xs text-gray-400 pt-2 border-t">
                    Created {task.created_at.toLocaleDateString()}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}