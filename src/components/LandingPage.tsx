import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, HelpCircle, FileText, Zap, Download, Sparkles, ArrowRight } from 'lucide-react';
import AdLeaderboard from './AdLeaderboard';
import SEO from './SEO';

interface LandingPageProps {
    data: {
        title: string;
        description: string;
        heroTitle: string;
        heroSubtitle: string;
        features: Array<{ title: string; description: string }>;
        benefits: string[];
        faq: Array<{ question: string; answer: string }>;
    };
}

const LandingPage: React.FC<LandingPageProps> = ({ data }) => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <SEO title={data.title} description={data.description} />

            {/* Hero Section */}
            <section className="pt-16 pb-12 px-4 text-center">
                <div className="max-w-5xl mx-auto">
                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 mb-6 leading-tight">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                            {data.heroTitle}
                        </span>
                    </h1>
                    <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-8 leading-relaxed">
                        {data.heroSubtitle}
                    </p>

                    {/* Main CTA Button */}
                    <Link
                        to="/"
                        className="inline-flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 transform"
                    >
                        <Sparkles className="w-5 h-5" />
                        Start Creating Now
                        <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>

            <AdLeaderboard className="mb-16" />

            {/* Features Grid */}
            <section className="py-16 px-4 bg-white/50 backdrop-blur-sm">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12">
                        Why Teachers Choose QP Creator
                    </h2>
                    <div className="grid md:grid-cols-3 gap-8">
                        {data.features.map((feature, idx) => (
                            <div key={idx} className="bg-white p-8 rounded-2xl shadow-lg border border-blue-100 hover:shadow-xl transition-shadow">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6">
                                    {idx === 0 ? <Zap className="w-6 h-6 text-blue-600" /> :
                                        idx === 1 ? <FileText className="w-6 h-6 text-blue-600" /> :
                                            <Download className="w-6 h-6 text-blue-600" />}
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Benefits List */}
            <section className="py-16 px-4">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-indigo-100">
                        <div className="p-8 md:p-12 grid md:grid-cols-2 gap-12 items-center">
                            <div>
                                <h3 className="text-3xl font-bold text-gray-900 mb-6">Key Benefits</h3>
                                <ul className="space-y-4">
                                    {data.benefits.map((benefit, idx) => (
                                        <li key={idx} className="flex items-start gap-3">
                                            <CheckCircle className="w-6 h-6 text-green-500 shrink-0 mt-0.5" />
                                            <span className="text-lg text-gray-700">{benefit}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="relative h-64 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center text-white text-center p-6">
                                <div>
                                    <div className="text-5xl font-black mb-2">10k+</div>
                                    <div className="text-blue-100 font-medium">Papers Generated</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <AdLeaderboard className="mb-16" />

            {/* FAQ Section */}
            <section className="py-16 px-4 bg-white/50 backdrop-blur-sm">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-bold text-center text-gray-900 mb-12">
                        Frequently Asked Questions
                    </h2>
                    <div className="space-y-6">
                        {data.faq.map((item, idx) => (
                            <div key={idx} className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-start gap-3">
                                    <HelpCircle className="w-5 h-5 text-blue-500 shrink-0 mt-1" />
                                    {item.question}
                                </h3>
                                <p className="text-gray-600 ml-8 leading-relaxed">
                                    {item.answer}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Final CTA */}
            <section className="py-20 px-4 text-center">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-6">
                        Ready to Transform Your Workflow?
                    </h2>
                    <p className="text-xl text-gray-600 mb-8">
                        Join thousands of smart educators saving time with AI.
                    </p>
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl hover:-translate-y-1 transform"
                    >
                        Start Creating Now <ArrowRight className="w-5 h-5" />
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default LandingPage;
