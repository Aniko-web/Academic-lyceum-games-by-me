import React from 'react';
import { Heart, Brain, BookOpen, FlaskConical, Play, CheckCircle } from 'lucide-react';

export const LyceumValuesSection: React.FC = () => {
  const guideSteps = [
    {
      num: '1',
      title: 'O‘yinni tanlang',
      desc: 'Hozirda “Mahalla: Bir Kun” o‘yini to‘liq ishga tushirilgan. Qolgan o‘yinlar esa bosqichma-bosqich qo‘shilmoqda.'
    },
    {
      num: '2',
      title: 'Qaror qabul qiling',
      desc: 'Har bir bosqichda hayotiy vaziyat beriladi. Siz to‘g‘ri deb bilgan javobni tanlaysiz.'
    },
    {
      num: '3',
      title: 'Natijangizni oling',
      desc: 'Oxirida qaysi ko‘rsatkichlaringiz (hurmat, mehr, hamjihatlik) yuqori chiqqanini va fe’l-atvoringiz xulosasini ko‘rasiz.'
    }
  ];

  const gamePurposes = [
    {
      icon: <Heart className="w-5 h-5 text-rose-600" />,
      title: 'Odamgarchilik va Mehr-oqibat',
      game: '“Mahalla: Bir Kun” o‘yini',
      desc: 'Qo‘shnilar bilan yaxshi yashash, kattalarni hurmat qilish, tozalik va hashar kabi milliy qadriyatlarni mustahkamlaydi.'
    },
    {
      icon: <Brain className="w-5 h-5 text-indigo-600" />,
      title: 'Tezkor Mantiq va Fikrlash',
      game: '“Al-Xorazmiy” va “Zakovat” o‘yinlari',
      desc: 'Qiyin vaziyatlarda shoshilmay to‘g‘ri qaror chiqarish, hisob-kitob va tezkor aql charxini oshiradi.'
    },
    {
      icon: <BookOpen className="w-5 h-5 text-amber-600" />,
      title: 'Tarix va Adabiyot Saboqlari',
      game: '“Jadidlar Izidan” o‘yini',
      desc: 'Tarixiy allomalarimiz va jadid bobolarimiz hayotini quruq yodlamay, sarguzasht kvest orqali his etishga yordam beradi.'
    },
    {
      icon: <FlaskConical className="w-5 h-5 text-cyan-600" />,
      title: 'Amaliy Ilm-fan va Laboratoriya',
      game: '“STEM Laboratoriya” o‘yini',
      desc: 'Fizika va kimyo qonuniyatlarini xavfsiz virtual tajribalarda amalda ko‘rish imkonini beradi.'
    }
  ];

  return (
    <section className="mt-12 pt-10 pb-6 border-t border-slate-200">
      
      {/* 1. Qanday o'ynaladi? - Oddiy 3 qadam */}
      <div className="mb-12">
        <div className="mb-6">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Oddiy qo‘llanma
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            O‘yin qanday o‘ynaladi?
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Hech qanday ro‘yxatdan o‘tish yoki o‘rnatish shart emas — barchasi brauzerda ishlaydi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {guideSteps.map((step, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col justify-between"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {step.num}
                </span>
                <h3 className="text-xs font-bold text-slate-900">
                  {step.title}
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed pl-8.5">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. O'yinlar o'quvchiga nima beradi? */}
      <div>
        <div className="mb-6">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Foydasi
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            Bu o‘yinlar o‘quvchiga nima beradi?
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Har bir o‘yin litseyda o‘tiladigan fanlar va tarbiyaviy soatlarga moslab tuzilgan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {gamePurposes.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/70 shrink-0">
                  {item.icon}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <span className="inline-block text-[10px] font-medium text-slate-400 mb-1">
                    {item.game}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};
