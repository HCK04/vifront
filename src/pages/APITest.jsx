import React, { useState, useEffect } from 'react';
import api from '../api';

const APITest = () => {
  const [clinics, setClinics] = useState([]);
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  // Professional profile test state (authenticated)
  const [prof, setProf] = useState(null);
  const [profLoading, setProfLoading] = useState(false);
  const [diplomesInput, setDiplomesInput] = useState('');
  const [profMessage, setProfMessage] = useState('');

  useEffect(() => {
    fetchAllClinics();
  }, []);

  const fetchAllClinics = async () => {
    try {
      setLoading(true);
      const response = await api.get('/clinics');
      console.log('All Clinics API Response:', response.data);
      setClinics(response.data.success ? response.data.data : []);
    } catch (error) {
      console.error('Error fetching clinics:', error);
      setClinics([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchClinicDetails = async (clinicId) => {
    try {
      setDetailLoading(true);
      const response = await api.get(`/clinics/${clinicId}`);
      console.log('Clinic Details API Response:', response.data);
      setSelectedClinic(response.data.success ? response.data.data : null);
    } catch (error) {
      console.error('Error fetching clinic details:', error);
      setSelectedClinic(null);
    } finally {
      setDetailLoading(false);
    }
  };

  // ===== Professional Profile Test Helpers =====
  const extractDiplomesFrom = (userObj) => {
    if (!userObj) return [];
    const prof = userObj.medecinProfile || userObj.kineProfile || userObj.orthophonisteProfile || userObj.psychologueProfile ||
                 userObj.doctor_profile || userObj.medecin_profile || userObj.kine_profile || userObj.orthophoniste_profile || userObj.psychologue_profile || {};
    let d = prof?.diplomes;
    if (!d) return [];
    if (Array.isArray(d)) return d;
    if (typeof d === 'string') {
      try {
        const parsed = JSON.parse(d);
        return Array.isArray(parsed) ? parsed : (d ? [d] : []);
      } catch (_) {
        return d ? [d] : [];
      }
    }
    return [];
  };

  const loadProfessional = async () => {
    try {
      setProfLoading(true);
      setProfMessage('');
      const { data } = await api.get('/professional/profile');
      console.log('Professional Profile API Response:', data);
      setProf(data);
      const currentDiplomes = extractDiplomesFrom(data);
      setDiplomesInput((currentDiplomes || []).join(', '));
    } catch (error) {
      console.error('Error loading professional profile:', error);
      setProf(null);
      setProfMessage('Failed to load professional profile (check auth).');
    } finally {
      setProfLoading(false);
    }
  };

  const updateDiplomes = async () => {
    if (!prof) {
      setProfMessage('Load professional profile first.');
      return;
    }
    try {
      setProfLoading(true);
      setProfMessage('');
      const arr = diplomesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      // Include required user fields to pass backend validation
      const payload = {
        name: prof.name,
        email: prof.email,
        phone: prof.phone || null,
        diplomes: JSON.stringify(arr),
      };

      await api.post('/professional/profile/update', payload);
      // Reload to verify
      await loadProfessional();
      setProfMessage('Diplômes updated and verified.');
    } catch (error) {
      console.error('Error updating diplomes:', error);
      setProfMessage('Failed to update diplomes. Check console for details.');
    } finally {
      setProfLoading(false);
    }
  };

  const renderRawData = (data, title) => {
    return (
      <div style={{ marginBottom: '20px', border: '1px solid #ccc', padding: '10px' }}>
        <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>{title}</h3>
        <pre style={{ 
          background: '#f5f5f5', 
          padding: '10px', 
          overflow: 'auto', 
          fontSize: '12px',
          whiteSpace: 'pre-wrap'
        }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    );
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>API Test - Clinics</h1>
      
      <div style={{ display: 'flex', gap: '20px' }}>
        {/* Clinics List */}
        <div style={{ flex: '1', maxWidth: '400px' }}>
          <h2>All Clinics</h2>
          {loading ? (
            <p>Loading clinics...</p>
          ) : (
            <div>
              <p>Total clinics: {clinics.length}</p>
              {clinics.map((clinic) => (
                <div 
                  key={clinic.id}
                  onClick={() => fetchClinicDetails(clinic.id)}
                  style={{
                    border: '1px solid #ddd',
                    padding: '10px',
                    margin: '10px 0',
                    cursor: 'pointer',
                    backgroundColor: selectedClinic?.id === clinic.id ? '#e3f2fd' : '#fff'
                  }}
                >
                  <strong>ID: {clinic.id}</strong><br/>
                  <strong>Name:</strong> {clinic.name}<br/>
                  <strong>Clinic Name:</strong> {clinic.nom_clinique || 'N/A'}<br/>
                  <strong>City:</strong> {clinic.ville}<br/>
                  <strong>Rating:</strong> {clinic.rating}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Clinic Details */}
        <div style={{ flex: '2' }}>
          <h2>Clinic Details</h2>
          {detailLoading ? (
            <p>Loading clinic details...</p>
          ) : selectedClinic ? (
            <div>
              <button 
                onClick={() => setSelectedClinic(null)}
                style={{ marginBottom: '20px', padding: '5px 10px' }}
              >
                Clear Selection
              </button>
              
              {renderRawData(selectedClinic, `Clinic ID: ${selectedClinic.id} - Complete Raw Data`)}
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                {/* Basic Info */}
                <div>
                  <h3>Basic Information</h3>
                  <table style={{ width: '100%', border: '1px solid #ccc', borderCollapse: 'collapse' }}>
                    <tbody>
                      {Object.entries(selectedClinic).map(([key, value]) => (
                        <tr key={key}>
                          <td style={{ border: '1px solid #ccc', padding: '5px', fontWeight: 'bold' }}>
                            {key}
                          </td>
                          <td style={{ border: '1px solid #ccc', padding: '5px' }}>
                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* JSON Fields */}
                <div>
                  <h3>Parsed JSON Fields</h3>
                  {selectedClinic.services && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong>Services:</strong>
                      <pre style={{ background: '#f0f0f0', padding: '5px', fontSize: '11px' }}>
                        {JSON.stringify(selectedClinic.services, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {selectedClinic.moyens_paiement && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong>Moyens de Paiement:</strong>
                      <pre style={{ background: '#f0f0f0', padding: '5px', fontSize: '11px' }}>
                        {JSON.stringify(selectedClinic.moyens_paiement, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {selectedClinic.moyens_transport && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong>Moyens de Transport:</strong>
                      <pre style={{ background: '#f0f0f0', padding: '5px', fontSize: '11px' }}>
                        {JSON.stringify(selectedClinic.moyens_transport, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {selectedClinic.jours_disponibles && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong>Jours Disponibles:</strong>
                      <pre style={{ background: '#f0f0f0', padding: '5px', fontSize: '11px' }}>
                        {JSON.stringify(selectedClinic.jours_disponibles, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {selectedClinic.gallery && (
                    <div style={{ marginBottom: '15px' }}>
                      <strong>Gallery:</strong>
                      <pre style={{ background: '#f0f0f0', padding: '5px', fontSize: '11px' }}>
                        {JSON.stringify(selectedClinic.gallery, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>

              {/* Key Fields Highlight */}
              <div style={{ marginTop: '20px', border: '2px solid #4CAF50', padding: '15px' }}>
                <h3 style={{ color: '#4CAF50' }}>Key Fields You Requested</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <strong>clinic_presentation:</strong><br/>
                    <span style={{ background: '#e8f5e8', padding: '5px', display: 'block', marginTop: '5px' }}>
                      {selectedClinic.clinic_presentation || 'NULL'}
                    </span>
                  </div>
                  <div>
                    <strong>clinic_services_description:</strong><br/>
                    <span style={{ background: '#e8f5e8', padding: '5px', display: 'block', marginTop: '5px' }}>
                      {selectedClinic.clinic_services_description || 'NULL'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p>Click on a clinic from the list to see its details</p>
          )}
        </div>
      </div>

      <hr style={{ margin: '30px 0' }} />

      <h1>API Test - Professional Profile (Authenticated)</h1>
      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: '1', maxWidth: '420px' }}>
          <h2>Load Profile</h2>
          <button onClick={loadProfessional} disabled={profLoading} style={{ padding: '6px 12px' }}>
            {profLoading ? 'Loading...' : 'Load My Professional Profile'}
          </button>
          {profMessage && (
            <p style={{ color: profMessage.includes('Failed') ? '#c62828' : '#2e7d32' }}>{profMessage}</p>
          )}
          {prof && (
            <div style={{ marginTop: '12px' }}>
              <div><strong>Name:</strong> {prof.name}</div>
              <div><strong>Email:</strong> {prof.email}</div>
              <div style={{ marginTop: '8px' }}>
                <strong>Current Diplômes (parsed):</strong>
                <div style={{ background: '#f5f5f5', padding: '6px', fontSize: '12px' }}>
                  {(extractDiplomesFrom(prof) || []).join(', ') || 'None'}
                </div>
              </div>
              <div style={{ marginTop: '8px' }}>
                <label><strong>Set Diplômes (comma separated)</strong></label>
                <input
                  type="text"
                  value={diplomesInput}
                  onChange={(e) => setDiplomesInput(e.target.value)}
                  style={{ width: '100%', padding: '8px', marginTop: '6px' }}
                  placeholder="Diplôme 1, Diplôme 2"
                />
                <button onClick={updateDiplomes} disabled={profLoading} style={{ marginTop: '10px', padding: '6px 12px' }}>
                  {profLoading ? 'Updating...' : 'Update Diplômes'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ flex: '2' }}>
          <h2>Raw Response</h2>
          {prof ? (
            <pre style={{ background: '#f5f5f5', padding: '10px', overflow: 'auto', fontSize: '12px', whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(prof, null, 2)}
            </pre>
          ) : (
            <p>No professional profile loaded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default APITest;
