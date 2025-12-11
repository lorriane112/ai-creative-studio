// components/ColorTestPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Upload, Wand2, Download, Loader2, RefreshCcw, Image as ImageIcon, Palette } from 'lucide-react';
import { ProcessingStatus } from '../types';
import { analyzeImageColors, ColorAnalysisReport } from '../services/colorAnalysisService';
import domtoimage from 'dom-to-image';

export const ColorTestPage: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [report, setReport] = useState<ColorAnalysisReport | null>(null);
    const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const reportRef = useRef<HTMLDivElement>(null); 

    useEffect(() => {
        if (file) {
            const url = URL.createObjectURL(file);
            setFileUrl(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [file]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            resetState();
        }
    };

    const resetState = () => {
        setStatus(ProcessingStatus.IDLE);
        setReport(null);
        setErrorMessage(null);
    };

    const handleSubmit = async () => {
        if (!file) {
            setErrorMessage("Please upload an image first.");
            return;
        }
        try {
            setStatus(ProcessingStatus.PROCESSING);
            setErrorMessage(null);
            const analysisReport = await analyzeImageColors(file);
            setReport(analysisReport);
            setStatus(ProcessingStatus.SUCCESS);
        } catch (error: any) {
            console.error("Color analysis failed:", error);
            setStatus(ProcessingStatus.ERROR);
            setErrorMessage(error.message || "Failed to analyze image colors. Please try again.");
        }
    };

    const handleDownloadReport = async () => {
        if (!reportRef.current) {
            console.error("Report reference not found for download.");
            return;
        }
        setStatus(ProcessingStatus.PROCESSING); 
        try {
            const dataUrl = await domtoimage.toPng(reportRef.current, {
                quality: 0.95,
                bgcolor: '#0f172a'
            });
            const link = document.createElement('a');
            link.download = `color-report-${Date.now()}.png`;
            link.href = dataUrl;
            link.click();
            setStatus(ProcessingStatus.SUCCESS);
        } catch (error) {
            console.error('oops, something went wrong!', error);
            setStatus(ProcessingStatus.ERROR);
            setErrorMessage("Failed to download report as image.");
        }
    };

    return (
        <div className="flex-grow overflow-y-auto p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
            {!file && (
                <div className="flex flex-col items-center justify-center py-10 animate-in fade-in zoom-in duration-500 min-h-[50vh]">
                    <div className="w-full max-w-xl text-center space-y-8">
                        <div className="space-y-4">
                            <h2 className="text-3xl md:text-4xl font-extrabold text-white">
                                Color <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-yellow-500">Analyzer</span>.
                            </h2>
                            <p className="text-slate-400 text-lg">
                                Upload an image to get an automatic color palette and recommendations.
                            </p>
                        </div>

                        <div className="relative group cursor-pointer">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            />
                            <div className="bg-slate-900 border-2 border-dashed border-slate-700 rounded-2xl p-12 flex flex-col items-center gap-4 group-hover:border-orange-500 group-hover:bg-slate-800/50 transition-all duration-300 shadow-xl">
                                <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                    <Upload className="w-8 h-8 text-orange-400" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-lg font-semibold text-white">Click or drag image here</p>
                                    <p className="text-sm text-slate-500">Supports PNG, JPG, WEBP</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {file && (
                <div className="flex flex-col lg:flex-row gap-8">
                    <div className={`flex-1 flex flex-col gap-4 transition-all duration-500 ${report ? 'lg:w-1/2' : 'w-full'}`}>
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                                <ImageIcon className="w-5 h-5 text-slate-400" />
                                Your Image
                            </h3>
                            <button
                                onClick={resetState}
                                className="text-sm text-slate-400 hover:text-white underline underline-offset-4"
                            >
                                Upload different image
                            </button>
                        </div>

                        <div className="relative w-full h-96 bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center p-4">
                            {fileUrl && (
                                <img
                                    src={fileUrl}
                                    alt="Uploaded"
                                    className="max-w-full max-h-full object-contain"
                                />
                            )}
                        </div>

                        {!report && (
                            <div className="mt-4 flex flex-col gap-4">
                                {status === ProcessingStatus.ERROR && errorMessage && (
                                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm text-center animate-in fade-in slide-in-from-top-2">
                                        {errorMessage}
                                    </div>
                                )}
                                <button
                                    onClick={handleSubmit}
                                    disabled={status === ProcessingStatus.PROCESSING || !file}
                                    className={`w-full py-4 text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-[0.98] bg-gradient-to-r from-orange-600 to-yellow-600 hover:from-orange-500 hover:to-yellow-500 shadow-orange-900/20`}
                                >
                                    {status === ProcessingStatus.PROCESSING ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Analyzing Colors...
                                        </>
                                    ) : (
                                        <>
                                            <Wand2 className="w-5 h-5" />
                                            Analyze Colors
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    {report && (
                        <div className="flex-1 flex flex-col gap-4 animate-in slide-in-from-right-8 duration-500 fade-in">
                            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                                <Palette className="w-5 h-5 text-orange-400" />
                                Color Report
                            </h3>
                            <div ref={reportRef} className="bg-slate-900 p-6 rounded-xl border border-orange-500/30 shadow-2xl space-y-6 flex-grow">
                                <h4 className="text-xl font-bold text-white mb-4">Dominant Colors</h4>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                    {report.dominantColors.map((color, index) => (
                                        <div key={index} className="flex flex-col items-center">
                                            <div
                                                className="w-full h-16 rounded-lg border border-slate-700 shadow-md"
                                                style={{ backgroundColor: color.hex }}
                                            ></div>
                                            <p className="mt-2 text-sm text-slate-300 font-medium">{color.hex}</p>
                                            <p className="text-xs text-slate-500">{color.name || `Color ${index + 1}`}</p>
                                        </div>
                                    ))}
                                </div>

                                <h4 className="text-xl font-bold text-white mt-6 mb-4">Color Palette</h4>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    {report.palette.map((color, index) => (
                                        <div
                                            key={index}
                                            className="w-10 h-10 rounded-full border border-slate-700 shadow-sm transition-transform hover:scale-110"
                                            style={{ backgroundColor: color.hex }}
                                            title={`${color.name || color.hex} (${(color.percentage * 100).toFixed(1)}%)`}
                                        ></div>
                                    ))}
                                </div>

                                <h4 className="text-xl font-bold text-white mt-6 mb-4">Mood & Recommendation</h4>
                                <div className="space-y-3">
                                    <p className="text-slate-300">
                                        <span className="font-semibold text-orange-200">Mood:</span> {report.mood}
                                    </p>
                                    <p className="text-slate-300">
                                        <span className="font-semibold text-orange-200">Recommendation:</span> {report.recommendation}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3">
                                <button
                                    onClick={resetState}
                                    className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-2"
                                >
                                    <RefreshCcw className="w-4 h-4" />
                                    Analyze New
                                </button>
                                <button
                                    onClick={handleDownloadReport}
                                    className="py-3 bg-white text-slate-900 hover:bg-slate-200 font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 transition-colors"
                                    disabled={status === ProcessingStatus.PROCESSING}
                                >
                                    {status === ProcessingStatus.PROCESSING ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Preparing...
                                        </>
                                    ) : (
                                        <>
                                            <Download className="w-5 h-5" />
                                            Download Report (PNG)
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

