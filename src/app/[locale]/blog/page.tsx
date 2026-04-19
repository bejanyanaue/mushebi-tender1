export const runtime = 'edge';

import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { blogData } from '@/data/blog';
import BlogCard from '@/components/Blog/BlogCard';
import Footer from '@/components/Footer';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const canonicalUrl = `https://mushebi.ge/${locale}/blog`;

    return {
        title: locale === 'ka' ? 'ბლოგი და რჩევები - Mushebi.ge' : locale === 'ru' ? 'Блог и полезные советы - Mushebi.ge' : 'Blog & Tips - Mushebi.ge',
        description: locale === 'ka' ? 'სასარგებლო სტატიები და რჩევები გადაბარგების, დასუფთავების და რემონტის შესახებ.' : locale === 'ru' ? 'Полезные статьи и советы по переездам, клинингу и ремонту в Тбилиси.' : 'Useful articles and tips on moving, cleaning, and repairs in Tbilisi.',
        alternates: {
            canonical: canonicalUrl,
            languages: {
                'ka': 'https://mushebi.ge/ka/blog',
                'ru': 'https://mushebi.ge/ru/blog',
                'en': 'https://mushebi.ge/en/blog',
            },
        },
    };
}

export default async function BlogIndexPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'Blog' });

    return (
        <main className="min-h-screen bg-[#FDFDFD]">
            {/* Header */}
            <header className="bg-slate-900 py-24 text-center px-4 relative overflow-hidden">
                <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-600/20 rounded-full blur-[100px] pointer-events-none"></div>
                <div className="container mx-auto relative z-10 max-w-3xl space-y-6">
                    <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight">{t('title')}</h1>
                    <p className="text-xl text-slate-400 font-medium max-w-xl mx-auto">{t('subtitle')}</p>
                </div>
            </header>

            {/* Grid */}
            <section className="container mx-auto max-w-6xl px-4 py-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {blogData.map(post => (
                        <BlogCard key={post.id} post={post} locale={locale} />
                    ))}
                </div>
            </section>

            <Footer />
        </main>
    );
}
