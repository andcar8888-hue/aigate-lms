import { motion } from 'framer-motion';
import { TestimonialsColumn, type Testimonial } from '../ui/testimonials-columns-1';

const testimonials: Testimonial[] = [
  {
    text: 'මට AI ගැන කලින් ලොකු දැනුමක් තිබ්බේ නෑ. Course එකේ step by step explain කරන නිසා videos හදන process එක ගොඩක් ලේසි වුණා. විශේෂයෙන් Master Prompts ටික මට ගොඩක් useful.',
    name: 'Nadeesha Perera',
  },
  {
    text: 'Facebook monetization ගැන YouTube videos ගොඩක් බැලුවත් හැමදේම scattered. මේ course එකේ අවශ්‍ය දේවල් එක තැනක තිබ්බ නිසා මට clear idea එකක් ආවා කොහොමද start කරන්න ඕන කියලා.',
    name: 'Kavindu Fernando',
  },
  {
    text: 'What I liked most was how practical the lessons were. I could follow the steps even without advanced technical knowledge, and the AI video modules were especially useful.',
    name: 'Dilani Jayasinghe',
  },
  {
    text: 'TikTok course එක තමයි මට වැඩිපුරම වැදගත් වුණේ. UK TikTok setup එක ගැන confused වෙලා හිටියේ. දැන් legitimate process එක ගැන හොඳ understanding එකක් තියෙනවා.',
    name: 'Tharindu Senanayake',
  },
  {
    text: 'Instead of buying separate courses for Facebook, TikTok and AI content creation, I was able to learn everything from one program. The lifetime access and future updates make it even more valuable.',
    name: 'Shalini De Silva',
  },
  {
    text: 'වයස නිසා technology ඉගෙනගන්න අමාරු වෙයි කියලා මුලින් හිතුවා. ඒත් lessons ටික සරලව explain කරන නිසා මටත් follow කරන්න පුළුවන් වුණා.',
    name: 'Isuru Madushanka',
  },
];

const firstColumn = testimonials.slice(0, 2);
const secondColumn = testimonials.slice(2, 4);
const thirdColumn = testimonials.slice(4, 6);

export default function Testimonials() {
  return (
    <section className="relative bg-slate-50 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true }}
          className="mx-auto flex max-w-[540px] flex-col items-center justify-center text-center"
        >
          <span className="rounded-full bg-brand-50 px-4 py-1 text-sm font-medium text-brand-700">
            Our Students Say It Best ❤️
          </span>
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl md:text-4xl">
            AI Gate Academy එක්ක ඉගෙනගත්ත අයගේ අත්දැකීම්
          </h2>
        </motion.div>

        <div className="mt-10 flex max-h-[740px] justify-center gap-6 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_25%,black_75%,transparent)]">
          <TestimonialsColumn testimonials={firstColumn} duration={15} />
          <TestimonialsColumn
            testimonials={secondColumn}
            className="hidden md:block"
            duration={19}
          />
          <TestimonialsColumn
            testimonials={thirdColumn}
            className="hidden lg:block"
            duration={17}
          />
        </div>
      </div>
    </section>
  );
}
