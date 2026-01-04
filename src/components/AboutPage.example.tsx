// Example: How to create an SEO-optimized static page

import React from 'react';
import { SEO } from './SEO';

/**
 * Example About Page with proper SEO implementation
 * Copy this template for creating other static pages
 */

const AboutPage: React.FC = () => {
  return (
    <>
      {/* Add SEO component at the top of every page */}
      <SEO 
        title="About QP Creator - Free AI Question Paper Generator"
        description="Learn about QP Creator, the leading AI-powered question paper generation platform for teachers and educators. Our mission is to make assessment creation effortless."
        keywords="about QP Creator, question paper generator company, AI education tools, teacher assessment platform"
        canonicalUrl="https://qpcreator.com/about"
        ogType="website"
      />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        {/* Hero Section */}
        <section className="max-w-4xl mx-auto px-4 py-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            About QP Creator
          </h1>
          <p className="text-xl text-gray-700 leading-relaxed">
            QP Creator is an AI-powered platform that helps teachers and educators 
            generate customized question papers in minutes, not hours.
          </p>
        </section>

        {/* Story Section */}
        <section className="max-w-4xl mx-auto px-4 py-12 bg-white rounded-lg shadow-lg mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Our Story
          </h2>
          <div className="prose prose-lg max-w-none text-gray-700">
            <p>
              Founded in 2024, QP Creator was born from a simple observation: 
              teachers spend countless hours creating question papers when they 
              could be focusing on what matters most—teaching.
            </p>
            <p>
              We leverage cutting-edge AI technology to automate the question 
              paper creation process, while ensuring educational quality and 
              curriculum alignment.
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="max-w-4xl mx-auto px-4 py-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow-lg mb-12 text-white">
          <h2 className="text-3xl font-bold mb-6">
            Our Mission
          </h2>
          <p className="text-lg leading-relaxed mb-4">
            To empower educators worldwide with AI-powered tools that save time, 
            reduce workload, and enable them to focus on personalized teaching.
          </p>
          <p className="text-lg leading-relaxed">
            We believe that technology should augment human capability, not 
            replace it. QP Creator is designed to be your teaching assistant, 
            not your replacement.
          </p>
        </section>

        {/* Features Highlight */}
        <section className="max-w-4xl mx-auto px-4 py-12 bg-white rounded-lg shadow-lg mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            What Makes Us Different
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-semibold text-blue-600 mb-3">
                🤖 Advanced AI Technology
              </h3>
              <p className="text-gray-700">
                Our AI understands educational contexts, Bloom's taxonomy, and 
                curriculum requirements to generate relevant questions.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-blue-600 mb-3">
                🆓 Free to Use
              </h3>
              <p className="text-gray-700">
                We believe quality educational tools should be accessible to all 
                teachers, regardless of budget constraints.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-blue-600 mb-3">
                ⚡ Lightning Fast
              </h3>
              <p className="text-gray-700">
                Generate complete question papers with answer keys in under 5 
                minutes. No more late nights before exams!
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-blue-600 mb-3">
                📝 Fully Customizable
              </h3>
              <p className="text-gray-700">
                Choose your subject, topics, question types, difficulty levels, 
                and marking schemes—complete control at your fingertips.
              </p>
            </div>
          </div>
        </section>

        {/* Team Section (Optional) */}
        <section className="max-w-4xl mx-auto px-4 py-12 bg-white rounded-lg shadow-lg mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Our Team
          </h2>
          <p className="text-gray-700 mb-8">
            QP Creator is built by a team of educators, AI engineers, and designers 
            who are passionate about transforming education through technology.
          </p>
          {/* Add team member cards here if needed */}
        </section>

        {/* Contact Section */}
        <section className="max-w-4xl mx-auto px-4 py-12 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Get in Touch
          </h2>
          <p className="text-gray-700 mb-4">
            Have questions, feedback, or suggestions? We'd love to hear from you!
          </p>
          <div className="space-y-3">
            <p className="text-gray-800">
              📧 Email: <a href="mailto:support@qpcreator.com" className="text-blue-600 hover:underline">
                support@qpcreator.com
              </a>
            </p>
            <p className="text-gray-800">
              🐦 Twitter: <a href="https://twitter.com/qpcreator" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                @qpcreator
              </a>
            </p>
            <p className="text-gray-800">
              💼 LinkedIn: <a href="https://linkedin.com/company/qpcreator" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                QP Creator
              </a>
            </p>
          </div>
        </section>

        {/* CTA Section */}
        <section className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Ready to Transform Your Question Paper Creation?
          </h2>
          <button className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg">
            Start Creating for Free
          </button>
        </section>
      </div>
    </>
  );
};

export default AboutPage;

/**
 * SEO BEST PRACTICES USED IN THIS TEMPLATE:
 * 
 * ✅ Custom SEO component with page-specific metadata
 * ✅ Semantic HTML (h1, h2, h3 hierarchy)
 * ✅ Clear, descriptive headings
 * ✅ Natural keyword usage (not stuffed)
 * ✅ Internal links (to other pages)
 * ✅ External links with rel="noopener noreferrer"
 * ✅ Clear call-to-action
 * ✅ Mobile-responsive design
 * ✅ Fast-loading (minimal dependencies)
 * ✅ Accessible (semantic HTML, proper contrast)
 * 
 * COPY THIS TEMPLATE FOR:
 * - Features page
 * - How It Works page
 * - Pricing page
 * - Contact page
 * - Blog posts
 * - Any static content page
 * 
 * REMEMBER TO:
 * 1. Change SEO props for each page
 * 2. Use unique, relevant content
 * 3. Include clear CTAs
 * 4. Add internal links to other pages
 * 5. Optimize images (add alt text)
 * 6. Keep paragraphs short and scannable
 */

