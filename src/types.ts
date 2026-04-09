/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrderCategory = 'College Projects' | 'Product Development' | 'PCB' | '3D' | 'Robotics Courses';

export type OrderStatus = 'Active' | 'Critical' | 'On Hold' | 'Verified' | 'Assembly' | 'Queued' | 'Audit Req.' | 'Completed';

export interface Component {
  id: string;
  name: string;
  source: string;
  rate: number;
  quantity: number;
  status?: 'Ordered' | 'Delivered';
}

export interface Milestone {
  id: string;
  title: string;
  weight: number;
  completed: boolean;
}

export interface Order {
  id: string; // Custom ID like CP010226
  title: string;
  customerName: string;
  place: string;
  contact: string;
  category: OrderCategory;
  budget: number;
  discount: number;
  receivedAmount: number;
  expenses: number;
  expectedCompletionDate: string;
  startedDate: string;
  actualCompletionDate?: string;
  status: OrderStatus;
  components: Component[];
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  source: string;
  rate: number;
  quantity: number;
}

export interface RoboticsStudent {
  id: string;
  studentName: string;
  place: string;
  standard: string;
  school: string;
  contact: string;
  courseType: string;
  duration: string;
  kitType: string;
  milestones: Milestone[];
  kitDelivered: boolean;
  paymentReceived: number;
  totalFee: number;
  createdAt: string;
}

export interface Settings {
  courseFees: Record<string, number>;
  statusPresets: OrderStatus[];
  categories: OrderCategory[];
}
