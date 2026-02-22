import { useState, useRef } from 'react';
import { FiUploadCloud, FiX, FiImage, FiFilm } from 'react-icons/fi';
import { uploadMedia } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function MediaUploader({ onUpload, mediaUrl, mediaType }) {
    const { user } = useAuth();
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [error, setError] = useState('');
    const fileRef = useRef(null);

    const handleFile = async (file) => {
        if (!file) return;

        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');

        if (!isImage && !isVideo) {
            setError('Only images and videos are supported');
            return;
        }

        // 50MB limit
        if (file.size > 50 * 1024 * 1024) {
            setError('File must be under 50MB');
            return;
        }

        setError('');
        setUploading(true);

        try {
            const url = await uploadMedia(file, user.id);
            onUpload(url, isVideo ? 'video' : 'image');
        } catch (err) {
            setError(err.message || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        handleFile(file);
    };

    const handleRemove = () => {
        onUpload('', '');
        setError('');
    };

    if (mediaUrl) {
        return (
            <div className="media-preview">
                {mediaType === 'video' ? (
                    <video src={mediaUrl} controls style={{ maxHeight: '300px', width: '100%' }} />
                ) : (
                    <img src={mediaUrl} alt="Preview" style={{ maxHeight: '300px', width: '100%', objectFit: 'cover' }} />
                )}
                <button
                    className="media-preview-remove"
                    onClick={handleRemove}
                    title="Remove media"
                    type="button"
                >
                    <FiX />
                </button>
            </div>
        );
    }

    return (
        <div>
            <div
                className={`media-uploader${dragOver ? ' dragging' : ''}`}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
            >
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*,video/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFile(e.target.files[0])}
                />

                {uploading ? (
                    <>
                        <div className="spinner" style={{ margin: '0 auto var(--space-3)' }} />
                        <p className="media-uploader-text">Uploading...</p>
                    </>
                ) : (
                    <>
                        <div className="media-uploader-icon">
                            <FiUploadCloud />
                        </div>
                        <p className="media-uploader-text">
                            Drop an image or video here, or click to browse
                        </p>
                        <p className="media-uploader-hint">
                            <FiImage style={{ verticalAlign: 'middle' }} /> Images &nbsp;
                            <FiFilm style={{ verticalAlign: 'middle' }} /> Videos — up to 50MB
                        </p>
                    </>
                )}
            </div>

            {error && <p className="form-error">{error}</p>}
        </div>
    );
}
