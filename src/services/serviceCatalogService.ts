import { apiClient } from './api';
import { ApiResponse, ServiceCatalogItem, CreateServiceInput } from '../types';

export const fetchServices = async (): Promise<ServiceCatalogItem[]> => {
  const response = await apiClient.get<ApiResponse<ServiceCatalogItem[]>>('/services');
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || 'Failed to retrieve services catalog');
  }
  return response.data.data;
};

export const createService = async (data: CreateServiceInput): Promise<ServiceCatalogItem> => {
  const response = await apiClient.post<ApiResponse<ServiceCatalogItem>>('/services', data);
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || 'Failed to create service');
  }
  return response.data.data;
};

export const updateService = async (
  id: string,
  data: Partial<CreateServiceInput>
): Promise<ServiceCatalogItem> => {
  const response = await apiClient.put<ApiResponse<ServiceCatalogItem>>(`/services/${id}`, data);
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || 'Failed to update service');
  }
  return response.data.data;
};

export const deleteService = async (id: string): Promise<void> => {
  const response = await apiClient.delete<ApiResponse<{ id: string }>>(`/services/${id}`);
  if (!response.data.success) {
    throw new Error(response.data.message || 'Failed to delete service');
  }
};
