/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function generateOrderId(category: string) {
  const prefixMap: Record<string, string> = {
    'College Projects': 'CP',
    'Product Development': 'PD',
    'PCB': 'PC',
    '3D': 'TD',
    'Robotics Courses': 'RC',
  };
  const prefix = prefixMap[category] || 'XX';
  const date = new Date();
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  const random = Math.floor(Math.random() * 100).toString().padStart(2, '0');
  return `${prefix}${day}${month}${year}${random}`;
}
