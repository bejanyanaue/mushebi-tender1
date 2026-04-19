import { notFound } from 'next/navigation';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { blogData } from '@/data/blog';
import { ArrowLeft, Clock, Calendar } from 'lucide-react';
import Footer from '@/components/Footer';
import BlogCTA from '@/components/Blog/BlogCTA';

export function generateStaticParams() {
    return blogData.flatMap((post) => [
        { locale: 'ka', slug: post.slug },
        { locale: 'ru', slug: post.slug },
        { locale: 'en', slug: post.slug },
    ]);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string, slug: string }> }) {
    const { locale, slug } = await params;
    const post = blogData.find(p => p.slug === slug);
    if (!post) return {};

    const title = post.title[locale as 'ka' | 'ru' | 'en'];
    const description = post.excerpt[locale as 'ka' | 'ru' | 'en'];
    const canonicalUrl = `https://mushebi.ge/${locale}/blog/${slug}`;

    return {
        title: `${title} | Mushebi.ge`,
        description,
        alternates: {
            canonical: canonicalUrl,
            languages: {
                'ka': `https://mushebi.ge/ka/blog/${slug}`,
                'ru': `https://mushebi.ge/ru/blog/${slug}`,
                'en': `https://mushebi.ge/en/blog/${slug}`,
            },
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            images: [
                {
                    url: post.thumbnail,
                    width: 1200,
                    height: 630,
                    alt: title,
                }
            ],
            type: 'article',
            publishedTime: post.date,
            authors: [post.author.name]
        }
    };
}

export default async function BlogPostPage({ params }: { params: Promise<{ locale: string, slug: string }> }) {
    const { locale, slug } = await params;
    try {
        setRequestLocale(locale);
        const t = await getTranslations({ locale, namespace: 'Blog' });

        const post = blogData.find(p => p.slug === slug);
        if (!post) {
            notFound();
        }

        const title = post.title[locale as 'ka' | 'ru' | 'en'];
        const content = post.content[locale as 'ka' | 'ru' | 'en'];

        const formattedDate = new Date(post.date).toLocaleDateString(
            locale === 'ka' ? 'ka-GE' : locale === 'ru' ? 'ru-RU' : 'en-US',
            { year: 'numeric', month: 'long', day: 'numeric' }
        );

        const jsonLd = {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: title,
            image: post.thumbnail,
            datePublished: post.date,
            dateModified: post.date,
            author: { '@type': 'Person', name: post.author.name },
            publisher: {
                '@type': 'Organization',
                name: 'Mushebi.ge',
                logo: { '@type': 'ImageObject', url: 'https://mushebi.ge/favicon.ico' }
            },
            description: post.excerpt[locale as 'ka' | 'ru' | 'en']
        };

        return (
            <main className="min-h-screen bg-white">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
                <header className="relative pt-32 pb-20 bg-slate-900 overflow-hidden">
                    <Image src={post.thumbnail} alt={title} fill className="object-cover opacity-20" priority />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent"></div>
                    <div className="container mx-auto px-4 max-w-4xl relative z-10">
                        <Link href="/blog" className="inline-flex items-center gap-2 text-emerald-400 font-bold hover:text-emerald-300 transition-colors mb-8 bg-slate-800/50 backdrop-blur pb-1 px-4 py-2 rounded-full border border-slate-700">
                            <ArrowLeft size={16} /> {t('back_to_blog')}
                        </Link>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-tight mb-8">{title}</h1>
                        <div className="flex flex-wrap items-center gap-6 text-slate-300 font-medium">
                            <div className="flex items-center gap-3">
                                <div className="relative w-12 h-12 rounded-full border-2 border-slate-700 overflow-hidden">
                                    <Image src={post.author.avatar} alt={post.author.name} fill className="object-cover" />
                                </div>
                                <div>
                                    <div className="text-white font-bold">{post.author.name}</div>
                                    <div className="text-sm text-slate-400">{post.author.role[locale as 'ka' | 'ru' | 'en']}</div>
                                </div>
                            </div>
                            <div className="h-8 w-px bg-slate-700 hidden sm:block"></div>
                            <div className="flex items-center gap-2">
                                <Calendar size={18} className="text-emerald-500" />
                                <time dateTime={post.date}>{formattedDate}</time>
                            </div>
                            <div className="flex items-center gap-2 bg-slate-800/50 px-3 py-1 rounded-full border border-slate-700">
                                <Clock size={16} className="text-emerald-500" />
                                <span className="text-sm font-bold">{post.readingTime}</span>
                            </div>
                        </div>
                    </div>
                </header>
                <article className="container mx-auto px-4 max-w-3xl py-16">
                    <div className="prose prose-lg md:prose-xl prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:text-slate-700">
                        {content.map((paragraph, index) => {
                            const parsedHTML = paragraph.replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900">$1</strong>');
                            return <p key={index} className="mb-8 leading-relaxed text-lg" dangerouslySetInnerHTML={{ __html: parsedHTML }} />;
                        })}
                    </div>
                    
                    <BlogCTA />
                </article>
                <Footer />
            </main>
        );
    } catch (e: any) {
        console.error('Error rendering blog post:', e);
        return <div className="p-20 text-center"><h1>Error loading post</h1><p>{e.message}</p></div>;
    }
}
