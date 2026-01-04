import React from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { CheckCircle, Zap, FileText, Download, ArrowRight, BookOpen, Star } from 'lucide-react';
import SEO from './SEO';
import AdLeaderboard from './AdLeaderboard';
import seoTargets from '../data/seoTargets.json';

const ProgrammaticLandingPage: React.FC = () => {
    const { className, subjectName } = useParams<{ className: string; subjectName: string }>();

    // 1. Validate URL Parameters against our whitelist
    // We extract the subject from the url pattern: ":subjectName-question-paper-generator"
    // So subjectName param will actually be "mathematics-question-paper-generator"
    // We need to strip the suffix.

    const cleanSubjectSlug = subjectName?.replace('-question-paper-generator', '') || '';

    const targetClass = seoTargets.classes.find(c => c.slug === className);
    const targetSubject = seoTargets.subjects.find(s => s.slug === cleanSubjectSlug);

    // If invalid URL, redirect to 404 or Home (Soft 404 logic)
    if (!targetClass || !targetSubject) {
        return <Navigate to="/" replace />;
    }

    const title = `Free ${targetClass.name} ${targetSubject.name} Question Paper Generator`;
    const description = `Create ${targetClass.name} ${targetSubject.name} question papers online with AI. Includes MCQs, long answers, and automatic answer keys. PDF export available.`;
    const keywords = `${targetClass.name} ${targetSubject.name} question paper generator, ${targetClass.name} ${targetSubject.name} test maker, free question paper generator`;

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <SEO
                title={title}
                description={description}
                canonical={`https://qpcreator.com/${targetClass.slug}/${targetSubject.slug}-question-paper-generator`}
            />

            {/* Breadcrumbs for Rich Snippets */}
            <nav className="bg-white border-b border-blue-100 py-3 px-4 text-sm text-gray-600">
                <div className="max-w-6xl mx-auto flex items-center gap-2">
                    <Link to="/" className="hover:text-blue-600">Home</Link>
                    <span>/</span>
                    <span className="capitalize">{targetClass.name}</span>
                    <span>/</span>
                    <span className="font-semibold text-blue-600">{targetSubject.name} Generator</span>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="pt-16 pb-12 px-4 text-center">
                <div className="max-w-4xl mx-auto">
                    <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
                        <Star className="w-4 h-4 fill-current" />
                        #1 Rated for {targetClass.name}
                    </div>
                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 mb-6 leading-tight">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                            {targetClass.name} {targetSubject.name}
                        </span>
                        <br />
                        Question Paper Generator
                    </h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8 leading-relaxed">
                        Stop typing questions manually. Generate a professional {targetClass.name} {targetSubject.name} exam paper in seconds with our advanced AI.
                    </p>

                    <Link
                        to="/"
                        className="inline-flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 transform"
                    >
                        <Zap className="w-5 h-5" />
                        Create {targetSubject.name} Paper Now
                        <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>

            <AdLeaderboard className="mb-16" />

            {/* Dynamic Content Grid */}
            <section className="py-16 px-4 bg-white/50 backdrop-blur-sm">
                <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900 mb-6">
                            Why use our {targetSubject.name} AI Generator?
                        </h2>
                        <p className="text-gray-600 text-lg mb-8 leading-relaxed">
                            Creating a balanced {targetClass.name} {targetSubject.name} paper requires covering specific syllabus topics and difficulty levels. Our AI understands the {targetClass.name} curriculum to create perfect assessments every time.
                        </p>

                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-6 h-6 text-green-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-bold text-gray-900">Syllabus Aligned</h4>
                                    <p className="text-gray-600 text-sm">Questions strictly from {targetClass.name} {targetSubject.name} curriculum.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-6 h-6 text-green-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-bold text-gray-900">Multiple Question Types</h4>
                                    <p className="text-gray-600 text-sm">MCQs, Case Study, and Long Answers supported.</p>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-6 h-6 text-green-500 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="font-bold text-gray-900">Automated Answer Key</h4>
                                    <p className="text-gray-600 text-sm">Get accurate solutions for every {targetSubject.name} question instantly.</p>
                                </div>
                            </li>
                        </ul>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-50">
                            <BookOpen className="w-8 h-8 text-blue-500 mb-4" />
                            <div className="font-bold text-2xl text-gray-900 mb-1">100%</div>
                            <div className="text-sm text-gray-500">Syllabus Coverage</div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-50">
                            <Download className="w-8 h-8 text-indigo-500 mb-4" />
                            <div className="font-bold text-2xl text-gray-900 mb-1">PDF</div>
                            <div className="text-sm text-gray-500">Instant Export</div>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-50 col-span-2">
                            <Zap className="w-8 h-8 text-yellow-500 mb-4" />
                            <div className="font-bold text-2xl text-gray-900 mb-1">Seconds</div>
                            <div className="text-sm text-gray-500">Average time to generate a {targetClass.name} paper</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Steps Section */}
            <section className="py-16 px-4">
                <div className="max-w-4xl mx-auto text-center">
                    <h2 className="text-3xl font-bold text-gray-900 mb-12">How to create {targetClass.name} {targetSubject.name} Papers</h2>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="relative">
                            <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4 relative z-10">1</div>
                            <h3 className="text-xl font-bold mb-2">Select Subject</h3>
                            <p className="text-gray-600">Choose "{targetClass.name}" and "{targetSubject.name}" from the dashboard menu.</p>
                        </div>
                        <div className="relative">
                            <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4 relative z-10">2</div>
                            <h3 className="text-xl font-bold mb-2">Enter Topics</h3>
                            <p className="text-gray-600">Paste your specific chapter names or syllabus topics.</p>
                        </div>
                        <div className="relative">
                            <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4 relative z-10">3</div>
                            <h3 className="text-xl font-bold mb-2">Export PDF</h3>
                            <p className="text-gray-600">Click generate and download your professional exam paper.</p>
                        </div>
                    </div>
                </div>
            </section>

            <AdLeaderboard className="mb-16" />

            {/* Final CTA */}
            <section className="py-20 px-4 text-center bg-blue-900 text-white">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-black mb-6">
                        Ready to teach {targetSubject.name} smarter?
                    </h2>
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 bg-white text-blue-900 px-8 py-4 rounded-xl text-lg font-bold hover:bg-blue-50 transition-colors shadow-lg transform hover:-translate-y-1"
                    >
                        Generate {targetSubject.name} Paper
                        <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default ProgrammaticLandingPage;
