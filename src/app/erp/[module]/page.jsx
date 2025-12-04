'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, Search, Filter, RefreshCw } from 'lucide-react';
import { Shimmer } from '@/components/ui/shimmer';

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
  const [exportMessage, setExportMessage] = useState(null);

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

  const handleExport = () => {
    if (records.length === 0) {
      setExportMessage({ type: 'error', text: 'No records to export' });
      setTimeout(() => setExportMessage(null), 3000);
      return;
    }

    try {
      const displayFields = getDisplayFields();
      
      // Create CSV header
      const headers = ['ID', ...displayFields.map(([_, fieldInfo]) => fieldInfo.string || 'Unknown')];
      const csvHeader = headers.join(',');
      
      // Create CSV rows
      const csvRows = records.map(record => {
        const row = [
          record.id,
          ...displayFields.map(([fieldName, fieldInfo]) => {
            const value = record[fieldName];
            
            // Format value for CSV
            let formattedValue = '';
            if (value === false || value === null || value === undefined) {
              formattedValue = '';
            } else if (Array.isArray(value)) {
              if (value.length === 2 && typeof value[1] === 'string') {
                formattedValue = value[1];
              } else {
                formattedValue = value.join('; ');
              }
            } else if (typeof value === 'boolean') {
              formattedValue = value ? 'Yes' : 'No';
            } else if (typeof value === 'object') {
              formattedValue = JSON.stringify(value);
            } else {
              formattedValue = String(value);
            }
            
            // Escape commas and quotes for CSV
            if (formattedValue.includes(',') || formattedValue.includes('"') || formattedValue.includes('\n')) {
              formattedValue = `"${formattedValue.replace(/"/g, '""')}"`;
            }
            
            return formattedValue;
          })
        ];
        return row.join(',');
      });
      
      // Combine header and rows
      const csvContent = [csvHeader, ...csvRows].join('\n');
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', `${moduleName}_export_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      // Show success message
      setExportMessage({ 
        type: 'success', 
        text: `Successfully exported ${records.length} records to CSV` 
      });
      setTimeout(() => setExportMessage(null), 3000);
    } catch (err) {
      console.error('Export error:', err);
      setExportMessage({ type: 'error', text: 'Failed to export data' });
      setTimeout(() => setExportMessage(null), 3000);
    }
  };

  if (loading && !moduleData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 border border-gray-200 rounded-2xl p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header Skeleton */}
          <div className="mb-6">
            <Shimmer className="h-6 w-48 mb-4" />
            
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <Shimmer className="h-8 w-64 mb-3" />
                  <Shimmer className="h-5 w-96 mb-2" />
                  <Shimmer className="h-4 w-72" />
                </div>
                
                <div className="flex gap-3">
                  <Shimmer className="h-10 w-28" />
                  <Shimmer className="h-10 w-28" />
                </div>
              </div>
            </div>
          </div>

          {/* Table Skeleton */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden p-6">
            <div className="space-y-4">
              <div className="flex gap-4">
                <Shimmer className="h-12 w-20" />
                <Shimmer className="h-12 flex-1" />
                <Shimmer className="h-12 flex-1" />
                <Shimmer className="h-12 flex-1" />
                <Shimmer className="h-12 flex-1" />
              </div>
              
              {[...Array(8)].map((_, i) => (
                <div key={i} className="flex gap-4">
                  <Shimmer className="h-10 w-20" />
                  <Shimmer className="h-10 flex-1" />
                  <Shimmer className="h-10 flex-1" />
                  <Shimmer className="h-10 flex-1" />
                  <Shimmer className="h-10 flex-1" />
                </div>
              ))}
            </div>
          </div>

          {/* Statistics Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-lg p-6">
                <Shimmer className="h-6 w-32 mb-3" />
                <Shimmer className="h-10 w-24" />
              </div>
            ))}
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
      <style jsx>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slideIn 0.3s ease-out;
        }
      `}</style>
        <div className="max-w-8xl mx-auto">
          {/* Toast Notification */}
          {exportMessage && (
            <div 
              className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in ${
                exportMessage.type === 'success' 
                  ? 'bg-green-600 text-white' 
                  : 'bg-red-600 text-white'
              }`}
            >
              {exportMessage.type === 'success' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
              <span className="font-medium">{exportMessage.text}</span>
            </div>
          )}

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
                  className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-black rounded-lg hover:bg-gray-300 transition-colors"
                  disabled={loading}
                >
                  <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                  Refresh
                </button>
                
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || records.length === 0}
                  title={records.length === 0 ? 'No records to export' : 'Export to CSV'}
                >
                  <Download size={18} />
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {loading ? (
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <Shimmer className="h-12 w-20" />
                  {[...Array(displayFields.length || 4)].map((_, i) => (
                    <Shimmer key={i} className="h-12 flex-1" />
                  ))}
                </div>
                
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="flex gap-4">
                    <Shimmer className="h-10 w-20" />
                    {[...Array(displayFields.length || 4)].map((_, j) => (
                      <Shimmer key={j} className="h-10 flex-1" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-200 to-gray-100 text-black">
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
                        <td className="px-4 py-3 text-sm font-medium text-black-700">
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
          )}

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
          {loading ? (
            <>
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-lg p-6">
                  <Shimmer className="h-6 w-32 mb-3" />
                  <Shimmer className="h-10 w-24" />
                </div>
              ))}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
