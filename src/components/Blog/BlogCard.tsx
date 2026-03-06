import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { BlogPost } from '@/data/blog';
import { useTranslations } from 'next-intl';
import { Clock, Calendar, ArrowRight } from 'lucide-react';

export default function BlogCard({ post, locale }: { post: BlogPost, locale: string }) {
    const t = useTranslations('Blog');

    // Format date based on locale
    const formattedDate = new Date(post.date).toLocaleDateString(
        locale === 'ka' ? 'ka-GE' : locale === 'ru' ? 'ru-RU' : 'en-US',
        { year: 'numeric', month: 'long', day: 'numeric' }
    );

    return (
        <article className="group bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full">
            <Link href={`/blog/${post.slug}`} className="relative h-64 w-full block overflow-hidden">
                <Image
                    src={post.thumbnail}
                    alt={post.title[locale as 'ka' | 'ru' | 'en']}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-sm">
                    <Clock size={14} className="text-emerald-500" /> {post.readingTime}
                </div>
            </Link>

            <div className="p-8 flex flex-col flex-grow">
                <div className="flex items-center gap-2 text-sm text-slate-400 font-medium mb-4">
                    <Calendar size={16} />
                    <time dateTime={post.date}>{formattedDate}</time>
                </div>

                <Link href={`/blog/${post.slug}`}>
                    <h3 className="text-2xl font-black text-slate-900 leading-tight mb-4 group-hover:text-emerald-600 transition-colors line-clamp-2">
                        {post.title[locale as 'ka' | 'ru' | 'en']}
                    </h3>
                </Link>

                <p className="text-slate-500 font-medium leading-relaxed mb-8 line-clamp-3 flex-grow">
                    {post.excerpt[locale as 'ka' | 'ru' | 'en']}
                </p>

                <div className="flex items-center justify-between mt-auto pt-6 border-t border-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-slate-100">
                            <Image src={post.author.avatar} alt={post.author.name} fill className="object-cover" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-slate-900">{post.author.name}</div>
                            <div className="text-xs text-slate-400 font-medium">{post.author.role[locale as 'ka' | 'ru' | 'en']}</div>
                        </div>
                    </div>

                    <Link href={`/blog/${post.slug}`} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                        <ArrowRight size={20} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                </div>
            </div>
        </article>
    );
}
