import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
    title?: string;
    description?: string;
    canonical?: string;
    noindex?: boolean;
}

const SEO: React.FC<SEOProps> = ({
    title,
    description,
    canonical,
    noindex = false
}) => {
    const siteTitle = 'QP Creator - Question Paper AI';
    const fullTitle = title ? `${title} | ${siteTitle}` : siteTitle;
    const siteDescription = 'Create professional, AI-powered question papers in minutes. Perfect for teachers and educators.';
    const fullDescription = description || siteDescription;

    // Use current URL if canonical not provided, stripping query parameters
    const getCleanUrl = () => {
        try {
            const url = new URL(window.location.href);
            return `${url.origin}${url.pathname}`;
        } catch {
            return window.location.href.split('?')[0];
        }
    };
    const fullCanonical = canonical || getCleanUrl();

    return (
        <Helmet>
            {/* Basic Meta Tags */}
            <title>{fullTitle}</title>
            <meta name="title" content={fullTitle} />
            <meta name="description" content={fullDescription} />
            {noindex && <meta name="robots" content="noindex, nofollow" />}

            {/* Canonical URL */}
            <link rel="canonical" href={fullCanonical} />

            {/* Open Graph / Facebook */}
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={fullDescription} />
            <meta property="og:url" content={fullCanonical} />

            {/* Twitter */}
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={fullDescription} />
            <meta name="twitter:url" content={fullCanonical} />
        </Helmet>
    );
};

export default SEO;
