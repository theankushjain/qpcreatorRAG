import React, { useState, useEffect } from 'react';
import { X, Download, Clock, CheckCircle } from 'lucide-react';
import AdInline from './AdInline';

interface DownloadVerificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    fileType: 'PDF' | 'DOCX';
}

const DownloadVerificationModal: React.FC<DownloadVerificationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    fileType
}) => {
    const [timeLeft, setTimeLeft] = useState(10); // 10 second timer
    const [canDownload, setCanDownload] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setTimeLeft(10);
            setCanDownload(false);

            const timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        setCanDownload(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            return () => clearInterval(timer);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={onClose}>
                    <div className="absolute inset-0 bg-gray-900 opacity-75"></div>
                </div>

                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

                <div className="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
                    <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                        <div className="sm:flex sm:items-start">
                            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
                                <Download className="h-6 w-6 text-blue-600" />
                            </div>
                            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                                <h3 className="text-xl leading-6 font-bold text-gray-900" id="modal-title">
                                    Preparing your {fileType}
                                </h3>
                                <div className="mt-2 text-sm text-gray-500">
                                    <p className="mb-4">
                                        Your {fileType} file is being generated. Please wait while we finalize the formatting.
                                    </p>

                                    {/* Ad Container - High Visibility */}
                                    <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 mb-4 flex justify-center" style={{ minHeight: '280px' }}>
                                        <AdInline />
                                    </div>

                                    <p className="text-xs text-gray-400 text-center">
                                        Advertisement supports our free tool
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                        <button
                            type="button"
                            disabled={!canDownload}
                            onClick={() => {
                                onConfirm();
                                onClose();
                            }}
                            className={`w-full inline-flex justify-center rounded-lg border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm ${canDownload
                                    ? 'bg-blue-600 hover:bg-blue-700'
                                    : 'bg-gray-400 cursor-not-allowed'
                                }`}
                        >
                            {canDownload ? (
                                <>
                                    <Download className="w-4 h-4 mr-2" />
                                    Download Now
                                </>
                            ) : (
                                <>
                                    <Clock className="w-4 h-4 mr-2 animate-pulse" />
                                    Wait {timeLeft}s...
                                </>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-3 w-full inline-flex justify-center rounded-lg border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DownloadVerificationModal;
