/**
 * Workflows service for handling API calls to the backend
 */

import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
const API_PREFIX = '/api/v1';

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
   async toggleWorkflow(id, status) {
     const response = await axios.post(`${API_BASE_URL}${API_PREFIX}/workflows/${id}/toggle`, {
       status: status
     });
     return response.data;
   }

    /**
     * Get workflow execution logs (optionally filtered by workflow_id)
     */
    async getWorkflowLogs(params = {}) {
      const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/logs`, {
        params
      });
      return response.data;
    }

   /**
    * Get CRM follow-ups created by workflows
    */
   async getFollowUps() {
     const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/followups`);
     return response.data;
   }

   /**
    * Get email template for a workflow
    */
   async getEmailTemplate(workflowId) {
     const response = await axios.get(`${API_BASE_URL}${API_PREFIX}/workflows/${workflowId}/template`);
     return response.data;
   }

   /**
    * Update email template for a workflow
    */
   async updateEmailTemplate(workflowId, templateData) {
     const response = await axios.put(`${API_BASE_URL}${API_PREFIX}/workflows/${workflowId}/template`, templateData);
     return response.data;
   }

   /**
    * Manually trigger a workflow event (for testing)
    */
   async triggerEvent(eventName, eventData) {
     const response = await axios.post(`${API_BASE_URL}${API_PREFIX}/workflows/trigger`, {
       event_name: eventName,
       event_data: eventData
     });
     return response.data;
   }
}

export default new WorkflowsService();