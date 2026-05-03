/**
 * Workflows service for handling API calls to the backend
 */

import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
const API_PREFIX = '/api';

class WorkflowsService {
  /**
   * Get all workflows with optional filtering
   */
  async getWorkflows(params = {}) {
    const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/`, {
      params
    });
    return response.data;
  }

  /**
   * Get a specific workflow by ID
   */
  async getWorkflowById(id) {
    const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/${id}`);
    return response.data;
  }

  /**
   * Create a new workflow
   */
  async createWorkflow(workflowData) {
    const response = await axios.post(`${API_BASE_URL}${API_PREFIX}/workflows/`, workflowData);
    return response.data;
  }

  /**
   * Update a workflow
   */
  async updateWorkflow(id, workflowData) {
    const response = await axios.put(`${API_BASE_URL}${API_PREFIX}/workflows/${id}`, workflowData);
    return response.data;
  }

  /**
   * Delete a workflow
   */
  async deleteWorkflow(id) {
    await axios.delete(`${API_BASE_URL}${API_PREFIX}/workflows/${id}`);
  }

  /**
   * Toggle workflow enabled/disabled status
   */
  async toggleWorkflow(id) {
    const response = await axios.post(`${API_BASE_URL}${API_PREFIX}/workflows/${id}/toggle`);
    return response.data;
  }

  /**
   * Execute a workflow manually
   */
  async executeWorkflow(id) {
    const response = await axios.post(`${API_BASE_URL}${API_PREFIX}/workflows/${id}/execute`);
    return response.data;
  }

  /**
   * Get workflow logs
   */
  async getWorkflowLogs(params = {}) {
    const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/logs/`, {
      params
    });
    return response.data;
  }

  /**
   * Get logs for a specific workflow
   */
  async getWorkflowSpecificLogs(workflowId, params = {}) {
    const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/${workflowId}/logs`, {
      params
    });
    return response.data;
  }

  /**
   * Get workflow statistics
   */
  async getWorkflowStats() {
    const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/stats/`);
    return response.data;
  }
}

export default new WorkflowsService();