import { apiClient } from './api';
import { ApiResponse, ServiceCatalogItem, CreateServiceInput } from '../types';

const STORAGE_KEY = 'service_catalog_items_cache';

const DEFAULT_SERVICES: ServiceCatalogItem[] = [
  {
    id: 'srv-1',
    name: 'Calibration & PCB Overhaul',
    price: 5000,
    category: 'Calibration',
    description: 'Complete transducer pressure calibration and printed circuit overhaul.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-2',
    name: 'Motherboard Circuit Repair & Chip Level Service',
    price: 4500,
    category: 'Hardware Repair',
    description: 'Diagnose and replace faulty micro-controllers, ICs, and smd capacitors.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-3',
    name: 'Display Panel & Touch Sensor Servicing',
    price: 3000,
    category: 'Display / UI',
    description: 'Repair ribbon cable, inverter board, and recalibrate capacitive touch overlay.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-4',
    name: 'Power Supply Unit (PSU) Repair & Overhaul',
    price: 2500,
    category: 'Power Supply',
    description: 'High voltage transformer check, bridge rectifier, and secondary voltage rails restoration.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-5',
    name: 'Sensor Calibration & Transducer Repair',
    price: 3500,
    category: 'Sensors',
    description: 'Optical, pressure, or thermal sensor zero-offset balancing and calibration.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-6',
    name: 'Ultrasonic Cleaning & Fluidics Flushing',
    price: 1800,
    category: 'Maintenance',
    description: 'De-clog internal fluid channels, peristaltic pump tubing, and ultrasonic chamber scrub.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-7',
    name: 'General Servicing & Full Diagnostics Check',
    price: 1200,
    category: 'General Servicing',
    description: 'Comprehensive electrical inspection, parameter testing, and dust cleaning.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'srv-8',
    name: 'Motor Drive Overhaul & Mechanical Tuning',
    price: 3500,
    category: 'Mechanical',
    description: 'Stepper motor gearing realignment, belt tensioning, and bearing lubrication.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const getStoredServices = (): ServiceCatalogItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore JSON parse errors
  }
  return DEFAULT_SERVICES;
};

const saveStoredServices = (services: ServiceCatalogItem[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(services));
  } catch {
    // Ignore localStorage errors
  }
};

export const fetchServices = async (): Promise<ServiceCatalogItem[]> => {
  try {
    const response = await apiClient.get<ApiResponse<ServiceCatalogItem[]>>('/services');
    if (response.data.success && Array.isArray(response.data.data) && response.data.data.length > 0) {
      saveStoredServices(response.data.data);
      return response.data.data;
    }
  } catch (err) {
    console.warn('Backend /services endpoint unavailable, using cached/default service catalog:', err);
  }

  // Fallback to localStorage or defaults
  const fallback = getStoredServices();
  saveStoredServices(fallback);
  return fallback;
};

export const createService = async (data: CreateServiceInput): Promise<ServiceCatalogItem> => {
  try {
    const response = await apiClient.post<ApiResponse<ServiceCatalogItem>>('/services', data);
    const item = response.data.data;
    if (response.data.success && item) {
      const current = getStoredServices();
      saveStoredServices([item, ...current.filter((s) => s.id !== item.id)]);
      return item;
    }
  } catch (err) {
    console.warn('Backend /services POST failed, saving to local state:', err);
  }

  // Local fallback creation
  const newService: ServiceCatalogItem = {
    id: `srv-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    name: data.name.trim(),
    price: Number(data.price) || 0,
    category: data.category || 'General Service',
    description: data.description || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const current = getStoredServices();
  const updated = [newService, ...current];
  saveStoredServices(updated);
  return newService;
};

export const updateService = async (
  id: string,
  data: Partial<CreateServiceInput>
): Promise<ServiceCatalogItem> => {
  try {
    const response = await apiClient.put<ApiResponse<ServiceCatalogItem>>(`/services/${id}`, data);
    const item = response.data.data;
    if (response.data.success && item) {
      const current = getStoredServices();
      saveStoredServices(current.map((s) => (s.id === id ? item : s)));
      return item;
    }
  } catch (err) {
    console.warn('Backend /services PUT failed, updating local state:', err);
  }

  // Local fallback update
  const current = getStoredServices();
  const index = current.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new Error('Service not found');
  }

  const existing = current[index];
  const updatedItem: ServiceCatalogItem = {
    ...existing,
    name: data.name !== undefined ? data.name.trim() : existing.name,
    price: data.price !== undefined ? Number(data.price) : existing.price,
    category: data.category !== undefined ? data.category : existing.category,
    description: data.description !== undefined ? data.description : existing.description,
    updatedAt: new Date().toISOString(),
  };

  current[index] = updatedItem;
  saveStoredServices(current);
  return updatedItem;
};

export const deleteService = async (id: string): Promise<void> => {
  try {
    await apiClient.delete<ApiResponse<{ id: string }>>(`/services/${id}`);
  } catch (err) {
    console.warn('Backend /services DELETE failed, deleting from local state:', err);
  }

  const current = getStoredServices();
  const filtered = current.filter((s) => s.id !== id);
  saveStoredServices(filtered);
};
