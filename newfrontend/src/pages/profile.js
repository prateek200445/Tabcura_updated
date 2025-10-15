import React, { useState, useRef, useEffect } from 'react';
import './profile.css';

const Profile = ({ user = {}, onLogout, onNavigateToSubscription }) => {
  // Add a useEffect to log received props for debugging
  useEffect(() => {
    console.log("Profile component mounted with user data:", user);
  }, [user]);

  // Ensure user object has all required properties with defaults
  const safeUser = {
    id: user?.id || "",
    name: user?.name || "John Doe",
    email: user?.email || "johndoe@example.com",
    username: user?.username || "johndoe"
  };

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const fileInputRef = useRef(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [showAIModal, setShowAIModal] = useState(false);
  const [uploadedPrescription, setUploadedPrescription] = useState(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const prescriptionInputRef = useRef(null);

  const [showHealthReportModal, setShowHealthReportModal] = useState(false);
  const [uploadedReport, setUploadedReport] = useState(null);
  const [reportAnalysisResult, setReportAnalysisResult] = useState(null);
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false);
  const reportInputRef = useRef(null);

  // Add a constant for the API base URL, defaulting to port 3001
  // but allowing it to be overridden by an environment variable if needed
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  // Fetch user documents when component mounts
  useEffect(() => {
    if (safeUser.id) {
      fetchUserDocuments();
    }
  }, [safeUser.id]);

  const fetchUserDocuments = async () => {
    try {
      if (!safeUser.id) {
        console.warn('Cannot fetch documents without user ID');
        return;
      }
      
      setIsLoading(true);
      console.log('Fetching documents for user ID:', safeUser.id);
      
      const response = await fetch(`${API_BASE_URL}/api/documents/${safeUser.id}`);
      
      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch documents');
        } else {
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
      }
      
      const data = await response.json();
      console.log('Fetched documents:', data);
      
      if (data.success && data.documents) {
        setDocuments(data.documents);
      } else {
        setDocuments([]);
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      setUploadError(error.message);
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleUserMenu = () => {
    setShowUserMenu(!showUserMenu);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setIsLoading(true);
      setUploadError('');

      console.log('Uploading file:', file.name, 'size:', file.size, 'type:', file.type);
      console.log('User ID:', safeUser.id);
      
      // Test API connectivity first
      try {
        const debugResponse = await fetch(`${API_BASE_URL}/api/debug`);
        const debugData = await debugResponse.json();
        console.log('API debug response:', debugData);
      } catch (debugError) {
        console.error('API debug failed:', debugError);
      }
      
      // Create FormData object
      const formData = new FormData();
      formData.append('document', file);
      formData.append('userId', safeUser.id);
      formData.append('documentType', 'Medical Document');

      // Log FormData contents
      console.log('FormData contents:');
      for (let [key, value] of formData.entries()) {
        console.log(`${key}: ${value instanceof File ? `File: ${value.name}` : value}`);
      }

      // Upload file to server - using absolute URL with base URL constant
      const uploadUrl = `${API_BASE_URL}/api/documents/upload`;
      console.log('Sending request to:', uploadUrl);
      
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
        // Do not set Content-Type header when sending FormData
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);
      
      if (!response.ok) {
        let errorMessage = `Server error: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          console.error('Error parsing error response:', e);
          const errorText = await response.text();
          console.error('Error response text:', errorText);
        }
        throw new Error(errorMessage);
      }

      const responseText = await response.text();
      console.log('Raw response:', responseText);
      
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch (parseError) {
        console.error('Error parsing JSON response:', parseError);
        throw new Error('Invalid response from server');
      }

      console.log('Upload successful:', data);
      
      // Refresh document list
      await fetchUserDocuments();
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(error.message || 'Failed to upload document');
    } finally {
      setIsLoading(false);
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handlePageChange = (page) => {
    setActivePage(page);
  };

  const handleViewDocument = (document) => {
    console.log('View document:', document);
    if (document.url) {
      window.open(`${API_BASE_URL}${document.url}`, '_blank');
    }
  };

  const handleDeleteDocument = async (documentId) => {
    try {
      setIsLoading(true);
      
      const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete document');
      }

      // Update document list
      setDocuments(documents.filter(doc => doc.id !== documentId));
      
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete document: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrescriptionUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      console.log('Files selected for analysis:', files);
      setUploadedPrescription(files);
      setAiAnalysisResult(null);
    }
  };

  const handleAnalyzePrescription = async () => {
    if (!uploadedPrescription) return;

    setIsAnalyzing(true);
    
    try {
      const formData = new FormData();
      // Add all files to formData with the same field name
      uploadedPrescription.forEach(file => {
        formData.append('prescription', file);
      });
      
      console.log('Sending prescriptions for analysis...');
      
      const response = await fetch(`${API_BASE_URL}/api/analyze/prescription`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error(await response.text());
      }
      
      const data = await response.json();
      console.log('Analysis result:', data);
      
      if (data.success && data.analysis) {
        setAiAnalysisResult(data.analysis);
      } else {
        throw new Error('Invalid analysis result format');
      }
    } catch (error) {
      console.error('Error during prescription analysis:', error);
      alert(`Analysis failed: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const openAIModal = () => {
    setShowAIModal(true);
    setUploadedPrescription(null);
    setAiAnalysisResult(null);
  };

  const closeAIModal = () => {
    setShowAIModal(false);
  };

  const handleNavigateToSubscription = () => {
    // Call the provided navigation function instead of showing an alert
    if (onNavigateToSubscription) {
      onNavigateToSubscription();
    } else {
      alert('Navigating to Premium Subscription page...');
    }
  };

  const openHealthReportModal = () => {
    setShowHealthReportModal(true);
    setUploadedReport(null);
    setReportAnalysisResult(null);
  };

  const closeHealthReportModal = () => {
    setShowHealthReportModal(false);
  };

  const handleReportUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      console.log('Medical report selected for analysis:', file);
      setUploadedReport(file);
      setReportAnalysisResult(null);
    }
  };

  const handleAnalyzeReport = () => {
    if (!uploadedReport) return;

    setIsAnalyzingReport(true);
    
    // Mock AI analysis - in a real app, you would call an API
    setTimeout(() => {
      // Mock different response types based on the file name
      let analysisData;
      
      if (uploadedReport.name.toLowerCase().includes('cbc') || 
          uploadedReport.name.toLowerCase().includes('blood')) {
        analysisData = {
          reportType: "Complete Blood Count (CBC)",
          date: "2023-08-15",
          summary: "Your blood test results are generally within normal limits with some minor concerns.",
          parameters: [
            {
              name: "Hemoglobin",
              value: "13.2 g/dL",
              range: "13.5 - 17.5 g/dL",
              status: "Slightly Low",
              interpretation: "Slight decrease in hemoglobin may indicate mild anemia. Consider increasing iron intake."
            },
            {
              name: "White Blood Cells",
              value: "8.3 x 10^9/L",
              range: "4.5 - 11.0 x 10^9/L",
              status: "Normal",
              interpretation: "White blood cell count is within normal range, indicating normal immune function."
            },
            {
              name: "Platelets",
              value: "295 x 10^9/L",
              range: "150 - 450 x 10^9/L",
              status: "Normal",
              interpretation: "Platelet count is normal, suggesting good blood clotting capacity."
            },
            {
              name: "Red Blood Cell Count",
              value: "4.1 x 10^12/L",
              range: "4.5 - 5.9 x 10^12/L",
              status: "Low",
              interpretation: "Red blood cell count is low. Consider consulting with a healthcare provider."
            }
          ],
          recommendations: [
            "Consider dietary changes to increase iron intake (leafy greens, red meat, beans)",
            "Follow up with your doctor in 3 months for a repeat CBC test",
            "Stay well hydrated"
          ]
        };
      } else if (uploadedReport.name.toLowerCase().includes('liver') || 
                uploadedReport.name.toLowerCase().includes('hepatic')) {
        analysisData = {
          reportType: "Liver Function Test (LFT)",
          date: "2023-08-15",
          summary: "Your liver function test results show some elevated liver enzymes that may require attention.",
          parameters: [
            {
              name: "ALT (Alanine Aminotransferase)",
              value: "65 U/L",
              range: "7 - 55 U/L",
              status: "Elevated",
              interpretation: "Elevated ALT may indicate liver inflammation. This requires medical attention."
            },
            {
              name: "AST (Aspartate Aminotransferase)",
              value: "45 U/L",
              range: "8 - 48 U/L",
              status: "Normal",
              interpretation: "AST is within normal range."
            },
            {
              name: "ALP (Alkaline Phosphatase)",
              value: "110 U/L",
              range: "45 - 115 U/L",
              status: "Normal",
              interpretation: "ALP is within normal range."
            },
            {
              name: "Total Bilirubin",
              value: "0.8 mg/dL",
              range: "0.1 - 1.2 mg/dL",
              status: "Normal",
              interpretation: "Total bilirubin is normal, indicating proper liver function in processing bilirubin."
            }
          ],
          recommendations: [
            "Consult with a healthcare provider regarding elevated ALT levels",
            "Limit alcohol consumption",
            "Consider follow-up testing in 1 month",
            "Maintain a balanced diet low in processed foods and high in fruits and vegetables"
          ]
        };
      } else {
        analysisData = {
          reportType: "General Medical Report",
          date: "2023-08-15",
          summary: "Your medical report has been analyzed. Most parameters appear within normal range, but please consult with your healthcare provider for a complete interpretation.",
          parameters: [
            {
              name: "Parameter 1",
              value: "Value 1",
              range: "Normal range",
              status: "Normal",
              interpretation: "This parameter is within normal limits."
            },
            {
              name: "Parameter 2",
              value: "Value 2",
              range: "Normal range",
              status: "Abnormal",
              interpretation: "This parameter is outside normal limits. Please consult with your doctor."
            }
          ],
          recommendations: [
            "Discuss these results with your healthcare provider",
            "Continue regular health check-ups",
            "Maintain a balanced diet and exercise regularly"
          ]
        };
      }
      
      setReportAnalysisResult(analysisData);
      setIsAnalyzingReport(false);
    }, 3000);
  };

  const filteredDocuments = activeTab === 'all' 
    ? documents 
    : documents.filter(doc => doc.type.toLowerCase() === activeTab);

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="logo"> <img src="/tabcura.png" alt="TabCura Dashboard Preview" /></div>
        </div>
        <div className="sidebar-menu">
          <button 
            className={`menu-item ${activePage === 'dashboard' ? 'active' : ''}`}
            onClick={() => handlePageChange('dashboard')}
          >
            <span className="menu-icon">📊</span>
            <span>Dashboard</span>
          </button>
          <button 
            className={`menu-item ${activePage === 'documents' ? 'active' : ''}`}
            onClick={() => handlePageChange('documents')}
          >
            <span className="menu-icon">📂</span>
            <span>Documents</span>
          </button>
          <button 
            className={`menu-item ${activePage === 'appointments' ? 'active' : ''}`}
            onClick={() => handlePageChange('appointments')}
          >
            <span className="menu-icon">📅</span>
            <span>Appointments</span>
          </button>
          <button 
            className={`menu-item ${activePage === 'prescriptions' ? 'active' : ''}`}
            onClick={() => handlePageChange('prescriptions')}
          >
            <span className="menu-icon">💊</span>
            <span>Prescriptions</span>
          </button>
          <button 
            className={`menu-item ${activePage === 'messages' ? 'active' : ''}`}
            onClick={() => handlePageChange('messages')}
          >
            <span className="menu-icon">💬</span>
            <span>Messages</span>
          </button>
          <button 
            className={`menu-item ${activePage === 'settings' ? 'active' : ''}`}
            onClick={() => handlePageChange('settings')}
          >
            <span className="menu-icon">⚙️</span>
            <span>Settings</span>
          </button>
        </div>
        <div className="sidebar-footer">
          <button className="logout-button" onClick={onLogout}>
            <span className="menu-icon">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="main-content">
        {/* Header */}
        <header className="dashboard-header">
          <div className="page-title">
            <h1>Dashboard</h1>
          </div>
          <div className="header-actions">
            <div className="search-bar">
              <input type="text" placeholder="Search..." />
              <button className="search-button">🔍</button>
            </div>
            {/* Replace notifications with premium subscription button */}
            <div className="premium-subscription">
              <button 
                className="premium-button" 
                onClick={handleNavigateToSubscription}
                title="Upgrade to Premium"
              >
                <span className="premium-icon">👑</span>
                <span className="premium-text">Premium</span>
              </button>
            </div>
            <div className="user-profile" onClick={toggleUserMenu}>
              <div className="user-avatar">{safeUser.name.charAt(0)}</div>
              <div className="user-name">{safeUser.name}</div>
              <span className="dropdown-icon">▼</span>
              {showUserMenu && (
                <div className="user-menu">
                  <div className="user-info">
                    <p className="user-name">{safeUser.name}</p>
                    <p className="user-email">{safeUser.email}</p>
                  </div>
                  <div className="menu-options">
                    <button>My Profile</button>
                    <button>Account Settings</button>
                    <button>Help Center</button>
                    <button onClick={onLogout}>Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        
        {/* Dashboard Content */}
        <div className="dashboard-content">
          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="card">
              <div className="card-icon hospitals">🏥</div>
              <div className="card-info">
                <h3>5</h3>
                <p>Connected Hospitals</p>
              </div>
            </div>
            <div className="card">
              <div className="card-icon doctors">👨‍⚕️</div>
              <div className="card-info">
                <h3>8</h3>
                <p>Connected Doctors</p>
              </div>
            </div>
            <div className="card">
              <div className="card-icon documents">📄</div>
              <div className="card-info">
                <h3>{documents.length}</h3>
                <p>Medical Documents</p>
              </div>
            </div>
            <div className="card">
              <div className="card-icon diseases">🔬</div>
              <div className="card-info">
                <h3>3</h3>
                <p>Diseases</p>
              </div>
            </div>
          </div>
          
          {/* AI Tools Section */}
          <div className="section ai-tools">
            <div className="section-header">
              <h2>AI Health Assistant</h2>
              <button className="view-all">View All Tools</button>
            </div>
            <div className="ai-tools-grid">
              <div className="ai-tool-card" onClick={openAIModal}>
                <div className="ai-tool-icon prescription-reader">🔍</div>
                <div className="ai-tool-info">
                  <h3>AI Prescription Reader</h3>
                  <p>Upload a prescription to get an instant digital breakdown</p>
                </div>
              </div>
              <div className="ai-tool-card" onClick={openHealthReportModal}>
                <div className="ai-tool-icon health-analyzer">📊</div>
                <div className="ai-tool-info">
                  <h3>Health Report Analyzer</h3>
                  <p>Get insights from your lab results and health reports</p>
                </div>
              </div>
              <div className="ai-tool-card">
                <div className="ai-tool-icon symptom-checker">🩺</div>
                <div className="ai-tool-info">
                  <h3>Symptom Checker</h3>
                  <p>Describe your symptoms and get preliminary guidance</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Recent Activities and Recent Documents */}
          <div className="dashboard-sections">
            <div className="section recent-activities">
              <div className="section-header">
                <h2>Recent Activities</h2>
                <button className="view-all">View All</button>
              </div>
              <div className="activity-list">
                <div className="activity-item">
                  <div className="activity-icon document">📄</div>
                  <div className="activity-details">
                    <h4>Medical Report Uploaded</h4>
                    <p>You uploaded blood test results</p>
                    <span className="activity-time">2 hours ago</span>
                  </div>
                </div>
                <div className="activity-item">
                  <div className="activity-icon appointment">📅</div>
                  <div className="activity-details">
                    <h4>Appointment Confirmed</h4>
                    <p>With Dr. Sarah Johnson</p>
                    <span className="activity-time">Yesterday</span>
                  </div>
                </div>
                <div className="activity-item">
                  <div className="activity-icon prescription">💊</div>
                  <div className="activity-details">
                    <h4>Prescription Renewed</h4>
                    <p>Lisinopril 10mg - 30 day supply</p>
                    <span className="activity-time">3 days ago</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="section recent-documents">
              <div className="section-header">
                <h2>Recent Documents</h2>
                <button 
                  className={`upload-button ${isLoading ? 'loading' : ''}`} 
                  onClick={handleUploadClick} 
                  disabled={isLoading}
                >
                  {isLoading ? 'Uploading...' : 'Upload New'}
                </button>
              </div>
              
              {uploadError && <div className="error-message">{uploadError}</div>}
              
              {isLoading && documents.length === 0 ? (
                <div className="loading-indicator">Loading documents...</div>
              ) : documents.length === 0 ? (
                <div className="empty-state-mini">
                  <p>No documents found.</p>
                  <button 
                    className="upload-button-small" 
                    onClick={handleUploadClick} 
                  >
                    Upload Your First Document
                  </button>
                </div>
              ) : (
                <div className="document-grid">
                  {filteredDocuments.slice(0, 4).map(doc => (
                    <div key={doc.id} className="document-card">
                      <div className="document-icon">📄</div>
                      <div className="document-info" onClick={() => handleViewDocument(doc)}>
                        <h3>{doc.name}</h3>
                        <p>{doc.type} • {doc.date}</p>
                      </div>
                      <button 
                        className="delete-document-btn" 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDocument(doc.id);
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                  {documents.length > 4 && (
                    <div className="more-documents-card" onClick={() => handlePageChange('documents')}>
                      <p>+{documents.length - 4} more documents</p>
                      <span>View all →</span>
                    </div>
                  )}
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                style={{ display: 'none' }} 
                onChange={handleFileUpload} 
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              />
            </div>
          </div>
          
          {/* User Activity Time Graph */}
          <div className="section activity-graph">
            <div className="section-header">
              <h2>User Activity</h2>
              <div className="graph-controls">
                <select defaultValue="week" className="time-selector">
                  <option value="day">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </div>
            </div>
            <div className="graph-container">
              <div className="graph-y-axis">
                <span>High</span>
                <span>Medium</span>
                <span>Low</span>
              </div>
              <div className="time-graph">
                {/* Sample graph bars */}
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '80%' }}></div>
                  <span className="graph-label">Mon</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '45%' }}></div>
                  <span className="graph-label">Tue</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '65%' }}></div>
                  <span className="graph-label">Wed</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar active" style={{ height: '90%' }}></div>
                  <span className="graph-label">Thu</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '50%' }}></div>
                  <span className="graph-label">Fri</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '30%' }}></div>
                  <span className="graph-label">Sat</span>
                </div>
                <div className="graph-bar-container">
                  <div className="graph-bar" style={{ height: '20%' }}></div>
                  <span className="graph-label">Sun</span>
                </div>
              </div>
            </div>
            <div className="graph-legend">
              <div className="legend-item">
                <div className="legend-color" style={{backgroundColor: '#3b82f6'}}></div>
                <span>Activity Level</span>
              </div>
              <p className="graph-description">Your most active day was Thursday with 12 activities.</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* AI Prescription Reader Modal */}
      {showAIModal && (
        <div className="modal-overlay">
          <div className="modal-container ai-modal">
            <div className="modal-header">
              <h2>TabCura AI Prescription Reader</h2>
              <button className="close-button" onClick={closeAIModal}>×</button>
            </div>
            <div className="modal-content">
              {!uploadedPrescription ? (
                <div className="upload-section">
                  <div className="upload-icon">📄</div>
                  <h3>Upload Your Prescription</h3>
                  <p>Our AI will analyze and extract the important information</p>
                  <button 
                    className="upload-prescription-btn"
                    onClick={() => prescriptionInputRef.current.click()}
                  >
                    Choose File
                  </button>
                  <input 
                    type="file" 
                    ref={prescriptionInputRef} 
                    style={{ display: 'none' }} 
                    onChange={handlePrescriptionUpload} 
                    accept=".jpg,.jpeg,.png,.pdf"
                    multiple
                  />
                </div>
              ) : aiAnalysisResult ? (
                <div className="analysis-result">
                  <div className="result-header">
                    <div className="result-icon">{aiAnalysisResult.type === 'lab_report' ? '🔬' : '💊'}</div>
                    <div>
                      <h3>{aiAnalysisResult.type === 'lab_report' ? 'Lab Report Analysis' : 'Prescription Analysis'} Complete</h3>
                      <p>Analyzed by Dr. {aiAnalysisResult.doctor} • Date: {aiAnalysisResult.date}</p>
                    </div>
                  </div>

                  {aiAnalysisResult.type === 'lab_report' ? (
                    // Lab Report Display
                    <>
                      <div className="lab-summary">
                        <h4>Summary</h4>
                        <p>{aiAnalysisResult.summary}</p>
                      </div>

                      <div className="lab-results">
                        <h4>Test Results ({aiAnalysisResult.lab_results.length})</h4>
                        <div className="lab-results-table">
                          <table>
                            <thead>
                              <tr>
                                <th>Test Name</th>
                                <th>Value</th>
                                <th>Normal Range</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {aiAnalysisResult.lab_results.map((result, index) => (
                                <tr key={index} className={result.status ? `status-${result.status.toLowerCase()}` : ''}>
                                  <td>{result.test}</td>
                                  <td>{result.value}</td>
                                  <td>{result.range}</td>
                                  <td className={`status ${result.status ? `status-${result.status.toLowerCase()}` : ''}`}>
                                    {result.status || 'Normal'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        
                        <div className="abnormal-summary">
                          <p><strong>Abnormal Values:</strong> {aiAnalysisResult.abnormal_flags} parameters outside normal range</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    // Prescription Display (existing code)
                    <div className="medications-list">
                      <h4>Medications ({aiAnalysisResult.medications.length})</h4>
                      {aiAnalysisResult.medications.map((med, index) => (
                        <div className="medication-item" key={index}>
                          <div className="medication-icon">💊</div>
                          <div className="medication-details">
                            <h5>{med.name} - {med.dosage}</h5>
                            <p><span className="med-label">Frequency:</span> {med.frequency}</p>
                            <p><span className="med-label">Duration:</span> {med.duration}</p>
                            <p><span className="med-label">Instructions:</span> {med.instructions}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="action-buttons">
                    <button className="secondary-button" onClick={() => {
                      setUploadedPrescription(null);
                      setAiAnalysisResult(null);
                    }}>Analyze Another</button>
                    <button className="primary-button">Save to My Records</button>
                  </div>
                </div>
              ) : (
                <div className="analyzing-section">
                  <div className={`loader ${isAnalyzing ? 'active' : ''}`}></div>
                  <h3>Analyzing Your Prescription</h3>
                  <p>This will take just a moment...</p>
                  
                  <div className="prescription-preview">
                    <div className="preview-header">
                      <p>{uploadedPrescription.length} file(s) selected</p>
                      <button className="change-file" onClick={() => setUploadedPrescription(null)}>Change</button>
                    </div>
                    <div className="preview-content">
                      {uploadedPrescription.map((file, index) => (
                        <div key={index} className="file-preview">
                          {file.type.includes('image') ? (
                            <img 
                              src={URL.createObjectURL(file)} 
                              alt={`Preview ${index + 1}`} 
                              className="prescription-image"
                            />
                          ) : (
                            <div className="file-icon">📄 {file.name}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <button 
                    className="analyze-button"
                    onClick={handleAnalyzePrescription}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? 'Analyzing...' : 'Start Analysis'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Health Report Analyzer Modal */}
      {showHealthReportModal && (
        <div className="modal-overlay">
          <div className="modal-container report-modal">
            <div className="modal-header">
              <h2>TabCura Health Report Analyzer</h2>
              <button className="close-button" onClick={closeHealthReportModal}>×</button>
            </div>
            <div className="modal-content">
              {!uploadedReport ? (
                <div className="upload-section">
                  <div className="upload-icon">📊</div>
                  <h3>Upload Your Medical Report</h3>
                  <p>Our AI will analyze your lab results and provide personalized insights</p>
                  <div className="report-type-examples">
                    <p>Supported report types: CBC, Liver Profile, Lipid Panel, etc.</p>
                  </div>
                  <button 
                    className="upload-report-btn"
                    onClick={() => reportInputRef.current.click()}
                  >
                    Choose Report
                  </button>
                  <input 
                    type="file" 
                    ref={reportInputRef} 
                    style={{ display: 'none' }} 
                    onChange={handleReportUpload} 
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                  />
                </div>
              ) : reportAnalysisResult ? (
                <div className="report-analysis-result">
                  <div className="result-header">
                    <div className="result-icon">📋</div>
                    <div>
                      <h3>{reportAnalysisResult.reportType} Analysis</h3>
                      <p>Report Date: {reportAnalysisResult.date}</p>
                    </div>
                  </div>
                  
                  <div className="report-summary">
                    <h4>Summary</h4>
                    <p>{reportAnalysisResult.summary}</p>
                  </div>
                  
                  <div className="parameters-table-container">
                    <h4>Parameters Analysis</h4>
                    <table className="parameters-table">
                      <thead>
                        <tr>
                          <th>Parameter</th>
                          <th>Value</th>
                          <th>Normal Range</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportAnalysisResult.parameters.map((param, index) => (
                          <tr key={index} className={`param-row ${param.status.toLowerCase().includes('normal') ? 'normal' : 'abnormal'}`}>
                            <td>{param.name}</td>
                            <td>{param.value}</td>
                            <td>{param.range}</td>
                            <td className={`status ${param.status.toLowerCase().includes('normal') ? 'normal-status' : 'abnormal-status'}`}>
                              {param.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="parameter-interpretations">
                    <h4>Interpretations</h4>
                    <div className="interpretation-list">
                      {reportAnalysisResult.parameters.map((param, index) => (
                        <div key={index} className="interpretation-item">
                          <div className="interpretation-header">
                            <strong>{param.name}:</strong>
                            <span className={`status-badge ${param.status.toLowerCase().includes('normal') ? 'normal-badge' : 'abnormal-badge'}`}>
                              {param.status}
                            </span>
                          </div>
                          <p>{param.interpretation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="recommendations-section">
                    <h4>Recommendations</h4>
                    <ul className="recommendations-list">
                      {reportAnalysisResult.recommendations.map((rec, index) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                    <div className="disclaimer">
                      <p><strong>Disclaimer:</strong> This analysis is generated by AI and should not replace professional medical advice. Always consult with your healthcare provider before making any health decisions.</p>
                    </div>
                  </div>
                  
                  <div className="action-buttons">
                    <button className="secondary-button" onClick={() => {
                      setUploadedReport(null);
                      setReportAnalysisResult(null);
                    }}>Analyze Another Report</button>
                    <button className="primary-button">Save to My Records</button>
                  </div>
                </div>
              ) : (
                <div className="analyzing-section">
                  <div className={`loader ${isAnalyzingReport ? 'active' : ''}`}></div>
                  <h3>Analyzing Your Medical Report</h3>
                  <p>Our AI is examining your report. This may take a few moments...</p>
                  
                  <div className="report-preview">
                    <div className="preview-header">
                      <p>{uploadedReport.name}</p>
                      <button className="change-file" onClick={() => setUploadedReport(null)}>Change</button>
                    </div>
                    <div className="preview-content">
                      {uploadedReport.type.includes('image') ? (
                        <img 
                          src={URL.createObjectURL(uploadedReport)} 
                          alt="Report preview" 
                          className="report-image"
                        />
                      ) : (
                        <div className="file-icon">📄</div>
                      )}
                    </div>
                  </div>
                  
                  <button 
                    className="analyze-button"
                    onClick={handleAnalyzeReport}
                    disabled={isAnalyzingReport}
                  >
                    {isAnalyzingReport ? 'Analyzing...' : 'Start Analysis'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
