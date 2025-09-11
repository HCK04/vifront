import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaQrcode, FaCamera, FaStop, FaCheckCircle, FaTimesCircle, FaUser, FaCrown, FaExclamationTriangle, FaShieldAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import jsQR from 'jsqr';
import { processScannedQRCode } from '../../utils/qrCodeGenerator';
import api from '../../api';

const QRScanner = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [doctorAuth, setDoctorAuth] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const scanIntervalRef = useRef(null);

  // Verify doctor authentication on component mount
  useEffect(() => {
    const verifyDoctorAuth = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError('Accès non autorisé - Authentification requise');
          return;
        }

        const response = await api.get('/user/profile');
        console.log('Doctor auth response:', response.data);
        
        const userRole = response.data.role?.name || response.data.role_name || response.data.role;
        console.log('Detected user role:', userRole);
        
        // More flexible role checking - check if user is accessing from doctor portal
        const isDoctorPortal = window.location.pathname.includes('/doc');
        const validDoctorRoles = ['medecin', 'kine', 'orthophoniste', 'psychologue', 'doctor'];
        
        if (validDoctorRoles.includes(userRole) || isDoctorPortal) {
          setDoctorAuth({
            verified: true,
            doctorId: response.data.id,
            doctorName: response.data.name || response.data.prenom + ' ' + response.data.nom,
            role: userRole || 'medecin'
          });
          console.log('Doctor authentication successful');
        } else {
          console.log('Role not recognized as doctor:', userRole);
          setError('Accès refusé - Seuls les professionnels de santé peuvent utiliser ce scanner');
        }
      } catch (error) {
        console.error('Doctor auth verification failed:', error);
        setError('Erreur de vérification d\'authentification');
      }
    };

    verifyDoctorAuth();
  }, []);

  // Start camera and scanning
  const startScanning = async () => {
    // Require professional authentication before opening the preview
    if (!doctorAuth || !doctorAuth.verified) {
      setError('Accès non autorisé - Authentification professionnelle requise');
      return;
    }
    try {
      setError('');
      setScannedData(null);
      setScanResult(null);
      // Ensure the <video> mounts before attaching stream
      setIsScanning(true);
      setVideoReady(false);
      setShowHint(false);
      setShowModal(true);
      await new Promise((resolve) => requestAnimationFrame(resolve));

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsScanning(false);
        setError('Appareil photo non pris en charge dans ce navigateur.');
        return;
      }

      // Warn if not a secure context (mobile browsers often require HTTPS)
      try {
        const host = (window.location.hostname || '').toLowerCase();
        const isLocal = /^localhost$|^127\.0\.0\.1$/.test(host);
        if (!window.isSecureContext && !isLocal) {
          setError("La caméra peut être bloquée sans HTTPS. Ouvrez la page en HTTPS sur mobile.");
        }
      } catch (_) {}

      let stream;
      try {
        // Use back camera only
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (_) {
        // Fallback to any camera
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      
      // Attach stream to video with retries (portal render can be async)
      streamRef.current = stream;
      const tryAttach = async () => {
        const video = videoRef.current;
        if (!video) return false;
        try {
          video.srcObject = stream;
        } catch (e) {
          try {
            const url = window.URL || window.webkitURL;
            video.src = url.createObjectURL(stream);
          } catch (_) {}
        }
        video.muted = true;
        video.playsInline = true;
        try { video.setAttribute('playsinline', 'true'); } catch(_) {}
        video.onloadedmetadata = () => {
          setVideoReady(true);
          try { video.play().catch(() => {}); } catch (_) {}
        };
        video.oncanplay = () => setVideoReady(true);
        video.onplaying = () => setVideoReady(true);
        try { await video.play(); } catch (_) { /* ignore */ }
        return true;
      };
      let attempts = 0;
      const attachLoop = async () => {
        if (await tryAttach()) {
          // Start scanning interval (idempotent)
          if (!scanIntervalRef.current) {
            scanIntervalRef.current = setInterval(() => {
              captureAndScan();
            }, 1000);
          }
          return;
        }
        if (++attempts < 40) setTimeout(attachLoop, 50);
      };
      attachLoop();
    } catch (err) {
      setIsScanning(false);
      const name = err?.name || 'CameraError';
      const msg = err?.message || '';
      setError(`Impossible d'accéder à la caméra (${name}). ${msg}`);
      setShowModal(false);
      console.error('Camera access error:', err);
    }
  };

  // Stop scanning
  const stopScanning = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    const v = videoRef.current;
    if (v) {
      try { v.pause(); } catch(_) {}
      try { v.srcObject = null; } catch(_) { try { v.src = ''; } catch(_) {} }
    }
    setVideoReady(false);
    setIsScanning(false);
    setShowModal(false);
  };

  // Capture frame and attempt to scan QR code
  const captureAndScan = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    try {
      // Get image data for QR code detection
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      
      // Use jsQR to detect QR codes
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });

      if (code) {
        console.log('QR Code detected:', code.data);
        handleQRInput(code.data);
        stopScanning(); // Stop scanning after successful detection
      }
      
    } catch (err) {
      console.error('QR scan error:', err);
    }
  };

  // Handle QR code input with doctor authentication check
  const handleQRInput = (qrText) => {
    // Check if doctor is authenticated
    if (!doctorAuth || !doctorAuth.verified) {
      setError('Scanner non autorisé - Authentification professionnelle requise');
      return;
    }

    try {
      const result = processScannedQRCode(qrText);
      setScannedData(qrText);
      
      if (result.success) {
        // Additional validation for patient QR codes
        if (result.data.profileType === 'patient') {
          setScanResult({
            isValid: true,
            data: {
              name: result.data.name,
              id: result.data.uid || result.data.id,
              isSubscribed: result.data.isSubscribed,
              profileType: result.data.profileType,
              scannedBy: {
                doctorId: doctorAuth.doctorId,
                doctorName: doctorAuth.doctorName,
                role: doctorAuth.role,
                scanTime: new Date().toISOString()
              }
            }
          });
          setError('');
        } else {
          setScanResult({
            isValid: false,
            error: 'Ce scanner est réservé aux codes QR de patients uniquement'
          });
          setError('Ce scanner est réservé aux codes QR de patients uniquement');
        }
      } else {
        setScanResult({
          isValid: false,
          error: result.error
        });
        setError(result.error);
      }
    } catch (err) {
      setError('Code QR invalide ou corrompu');
      setScanResult({
        isValid: false,
        error: 'Code QR invalide ou corrompu'
      });
    }
  };

  // Handle file upload for QR code
  const handleFileUpload = (file) => {
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0);
        
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        
        if (code) {
          handleQRInput(code.data);
        } else {
          setError('Aucun code QR détecté dans l\'image');
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Handle drag and drop events
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        handleFileUpload(file);
      } else {
        setError('Veuillez déposer un fichier image');
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  // Ensure stream attaches to <video> if it mounts slightly later
  useEffect(() => {
    if (!isScanning) return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      try { video.play(); } catch (_) {}
    }
  }, [isScanning]);

  // Show a helpful hint if video doesn't become ready shortly
  useEffect(() => {
    if (!isScanning || videoReady) return;
    const t = setTimeout(() => setShowHint(true), 3500);
    return () => clearTimeout(t);
  }, [isScanning, videoReady]);

  // Close on ESC and lock scroll when modal is open
  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e) => { if (e.key === 'Escape') stopScanning(); };
    document.addEventListener('keydown', onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [showModal]);

  return (
    <>
    <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
        <FaQrcode className="text-blue-600 mr-3" />
        Scanner QR Code Patient
      </h2>

      <div className="space-y-6">
        {/* Scanner Controls */}
        <div className="flex gap-4 justify-center">
          {!isScanning ? (
            <button
              onClick={startScanning}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              <FaCamera />
              Démarrer le Scanner
            </button>
          ) : (
            <button
              onClick={stopScanning}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              <FaStop />
              Arrêter le Scanner
            </button>
          )}
        </div>

        {/* Camera preview is shown in a popup modal to match the requested UX */}

        {/* Drag and Drop Upload Area */}
        <div 
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
            isDragOver 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <FaQrcode className={`mx-auto text-4xl mb-4 ${isDragOver ? 'text-blue-500' : 'text-gray-400'}`} />
          <p className={`text-lg font-medium mb-2 ${isDragOver ? 'text-blue-700' : 'text-gray-700'}`}>
            {isDragOver ? 'Déposez l\'image ici' : 'Glissez-déposez une image QR'}
          </p>
          <p className="text-sm text-gray-500 mb-4">
            ou cliquez pour sélectionner un fichier
          </p>
          
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFileUpload(e.target.files[0])}
            className="hidden"
            id="qr-upload"
          />
          <label
            htmlFor="qr-upload"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer transition-colors"
          >
            <FaQrcode />
            Sélectionner Image
          </label>
        </div>

        {/* QR Code Input */}
        <div className="border-t pt-4">
          <p className="text-sm text-gray-600 mb-3">Ou saisir le code QR manuellement:</p>
          <div className="flex gap-2">
            <textarea
              placeholder="Coller le contenu du code QR ici..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg h-16 resize-none"
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && e.target.value) {
                  e.preventDefault();
                  handleQRInput(e.target.value);
                }
              }}
            />
            <button
              onClick={() => {
                const input = document.querySelector('textarea[placeholder*="Coller le contenu"]');
                if (input.value.trim()) handleQRInput(input.value.trim());
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 self-start"
            >
              Vérifier
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2"
          >
            <FaTimesCircle />
            {error}
          </motion.div>
        )}

        {/* Scan Result */}
        {scanResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="border rounded-lg p-6 bg-gray-50"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Résultat du Scan</h3>
              {scanResult.isValid ? (
                <FaCheckCircle className="text-green-500 text-xl" />
              ) : (
                <FaTimesCircle className="text-red-500 text-xl" />
              )}
            </div>

            {scanResult.isValid ? (
              <div className="space-y-4">
                {/* Patient Info */}
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <FaUser className="text-blue-600" />
                    Informations Patient
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <span className="text-sm text-gray-500">Nom:</span>
                      <p className="font-medium">{scanResult.data.name}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-500">ID Patient:</span>
                      <p className="font-medium">{scanResult.data.id}</p>
                    </div>
                  </div>
                </div>

                {/* Subscription Status */}
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <FaCrown className="text-yellow-500" />
                    Statut d'Abonnement
                  </h4>
                  <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-center justify-center ${
                    scanResult.data.isSubscribed 
                      ? 'bg-green-100 text-green-800 border-2 border-green-300' 
                      : 'bg-red-100 text-red-800 border-2 border-red-300'
                  }`}>
                    {scanResult.data.isSubscribed ? (
                      <>
                        <FaCheckCircle className="text-lg" />
                        <span className="font-bold text-lg">L'utilisateur a un abonnement</span>
                      </>
                    ) : (
                      <>
                        <FaExclamationTriangle className="text-lg" />
                        <span className="font-bold text-lg">L'utilisateur n'a pas d'abonnement</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Security Status */}
                <div className="bg-white p-4 rounded-lg border">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                    <FaShieldAlt className="text-green-600" />
                    Vérification de Sécurité
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-green-700">
                      <FaCheckCircle />
                      <span>Code QR authentique et non modifié</span>
                    </div>
                    <div className="flex items-center gap-2 text-blue-700">
                      <FaShieldAlt />
                      <span>Scanné par: Dr. {scanResult.data.scannedBy?.doctorName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaCheckCircle />
                      <span>Scan autorisé pour professionnel de santé</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => {
                      setScannedData(null);
                      setScanResult(null);
                    }}
                    className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
                  >
                    Nouveau Scan
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <FaTimesCircle className="text-red-500 text-3xl mx-auto mb-3" />
                <p className="text-red-700 font-medium">Code QR invalide ou corrompu</p>
                <p className="text-sm text-gray-600 mt-2">
                  Le code QR ne peut pas être vérifié. Veuillez demander au patient de présenter un nouveau code QR.
                </p>
                <button 
                  onClick={() => {
                    setScannedData(null);
                    setScanResult(null);
                    setError('');
                  }}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Réessayer
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>

    {showModal && createPortal(
      <div
        className="fixed inset-0 flex items-center justify-center bg-transparent"
        onClick={(e) => { if (e.target === e.currentTarget) stopScanning(); }}
        role="dialog"
        aria-modal="true"
        aria-label="Scanner QR Code"
        style={{ zIndex: 2147483647 }}
      >
        <div className="relative bg-white rounded-xl shadow-2xl p-3 md:p-4" style={{ width: '520px', maxWidth: '92vw' }}>
          <button
            onClick={stopScanning}
            className="absolute top-2 right-2 px-3 py-1.5 text-sm rounded-md bg-gray-100 hover:bg-gray-200 text-gray-800 border"
            aria-label="Fermer"
          >
            Fermer
          </button>
          <div className="relative w-full rounded-lg overflow-hidden border border-gray-200 bg-black" style={{ paddingTop: '100%' }}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            {!videoReady && (
              <div className="absolute inset-0 flex items-center justify-center text-white text-sm bg-black/30">
                Initialisation de la caméra...
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body
    )}
    </>
  );
};

export default QRScanner;
