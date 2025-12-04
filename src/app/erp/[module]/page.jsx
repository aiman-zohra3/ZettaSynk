'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Search, Filter, RefreshCw } from 'lucide-react';

export default function ModuleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const moduleName = params.module;
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [moduleData, setModuleData] = useState(null);
  const [records, setRecords] = useState([]);
  const [fields, setFields] = useState({});
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');

  // Module display names
  const moduleDisplayNames = {
    'blog': 'Blog Posts',
    'sales': 'Sales Orders',
    'accounting': 'Accounting Entries',
    'project': 'Projects',
    'appointments': 'Appointments',
    'inventory': 'Inventory',
    'email-marketing': 'Email Marketing',
    'employees': 'Employees',
    'time-off': 'Time Off',
    'recruitment': 'Recruitment'
  };

  const fetchModuleData = async (page = 1) => {
    setLoading(true);
    setError(null);
    
    try {
      const offset = (page - 1) * recordsPerPage;
      const response = await fetch(`/api/odoo/modules/${moduleName}?offset=${offset}&limit=${recordsPerPage}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch module data');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setModuleData(data);
        setRecords(data.records || []);
        setFields(data.fields || {});
        setTotalCount(data.total_count || 0);
      } else {
        throw new Error(data.message || 'Failed to load data');
      }
    } catch (err) {
      console.error('Error fetching module data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModuleData(currentPage);
  }, [moduleName, currentPage]);

  const handleRefresh = () => {
    fetchModuleData(currentPage);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalPages = Math.ceil(totalCount / recordsPerPage);

  // Get important fields to display (excluding system fields)
  const getDisplayFields = () => {
    if (!fields || Object.keys(fields).length === 0) return [];
    
    const excludeFields = ['__last_update', 'write_date', 'create_date', 'write_uid', 'create_uid', 'message_ids', 'activity_ids'];
    const importantFields = Object.entries(fields)
      .filter(([key]) => !key.startsWith('_') && !excludeFields.includes(key))
      .slice(0, 8); // Limit to 8 fields for display
    
    return importantFields;
  };

  const formatFieldValue = (value, fieldInfo) => {
    if (value === false || value === null || value === undefined) {
      return '-';
    }
    
    if (Array.isArray(value)) {
      if (value.length === 2 && typeof value[1] === 'string') {
        return value[1]; // Many2one field [id, name]
      }
      return value.length > 0 ? `${value.length} items` : '-';
    }
    
    if (typeof value === 'boolean') {
      return value ? '✓' : '✗';
    }
    
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    
    const str = String(value);
    return str.length > 50 ? str.substring(0, 50) + '...' : str;
  };

  if (loading && !moduleData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => router.back()}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={20} />
            Back to ERP Dashboard
          </button>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-red-800 mb-2">Error Loading Data</h2>
            <p className="text-red-600">{error}</p>
            <button
              onClick={handleRefresh}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayFields = getDisplayFields();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 border border-gray-200 rounded-2xl p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={20} />
            Back to ERP Dashboard
          </button>
          
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {moduleDisplayNames[moduleName] || moduleName}
                </h1>
                <p className="text-gray-600">
                  Showing {records.length} of {totalCount} records from Odoo
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Model: <code className="bg-gray-100 px-2 py-1 rounded">{moduleData?.model}</code>
                </p>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={handleRefresh}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  disabled={loading}
                >
                  <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                  Refresh
                </button>
                
                <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                  <Download size={18} />
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                  {displayFields.map(([fieldName, fieldInfo]) => (
                    <th key={fieldName} className="px-4 py-3 text-left text-sm font-semibold">
                      {fieldInfo.string || fieldName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={displayFields.length + 1} className="px-4 py-8 text-center text-gray-500">
                      No records found
                    </td>
                  </tr>
                ) : (
                  records.map((record, index) => (
                    <tr 
                      key={record.id} 
                      className={`hover:bg-blue-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-blue-600">
                        #{record.id}
                      </td>
                      {displayFields.map(([fieldName, fieldInfo]) => (
                        <td key={fieldName} className="px-4 py-3 text-sm text-gray-700">
                          {formatFieldValue(record[fieldName], fieldInfo)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="border-t border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Page <span className="font-medium">{currentPage}</span> of{' '}
                  <span className="font-medium">{totalPages}</span>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <div className="flex gap-1">
                    {[...Array(Math.min(5, totalPages))].map((_, i) => {
                      const pageNum = currentPage <= 3 ? i + 1 : currentPage - 2 + i;
                      if (pageNum > totalPages) return null;
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-3 py-2 rounded-lg ${
                            currentPage === pageNum
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Records</h3>
            <p className="text-3xl font-bold text-blue-600">{totalCount}</p>
          </div>
          
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Fields Available</h3>
            <p className="text-3xl font-bold text-purple-600">{Object.keys(fields).length}</p>
          </div>
          
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Current Page</h3>
            <p className="text-3xl font-bold text-green-600">{currentPage} / {totalPages}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
