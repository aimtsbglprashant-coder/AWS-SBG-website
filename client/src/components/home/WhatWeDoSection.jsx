import React from 'react';
import { Cloud, Cpu, ShieldCheck, BarChart3, Wrench, Terminal, ArrowUpRight } from 'lucide-react';
import { SectionHeading } from '../common/grid/SectionHeading';

export const WhatWeDoSection = () => {
  const topics = [
    {
      code: '01',
      title: 'AWS Cloud Computing',
      desc: 'Master global cloud architecture, Elastic Compute (EC2), S3 storage tiers, VPC isolation, and resilient serverless patterns.',
      icon: Cloud,
      accent: '#A855F7'
    },
    {
      code: '02',
      title: 'Artificial Intelligence',
      desc: 'Deploy state-of-the-art Generative AI with Amazon Bedrock, fine-tune foundation models, and orchestrate automated LLM agents.',
      icon: Cpu,
      accent: '#EC45E8'
    },
    {
      code: '03',
      title: 'Cloud Security',
      desc: 'Implement Zero Trust identity boundaries, AWS IAM least-privilege roles, GuardDuty threat detection, and automated WAF defenses.',
      icon: ShieldCheck,
      accent: '#FF9800'
    },
    {
      code: '04',
      title: 'Business Analytics',
      desc: 'Architect data lakes using Amazon Athena, Glue ETL pipelines, and QuickSight visual dashboards for scalable enterprise insights.',
      icon: BarChart3,
      accent: '#A855F7'
    },
    {
      code: '05',
      title: 'Hands-on Workshops',
      desc: 'Execute real cloud quests, build live deployments during campus hackathons, and launch production-grade cloud infrastructure.',
      icon: Wrench,
      accent: '#EC45E8'
    },
    {
      code: '06',
      title: 'Technical Learning',
      desc: 'Deep-dive into Infrastructure as Code (Terraform/CDK), containerized microservices (ECS), and AWS certification preparation.',
      icon: Terminal,
      accent: '#FF9800'
    }
  ];

  return (
    <section className="py-20 lg:py-24 bg-[#F8FAFC] dark:bg-[#171C26] border-b border-slate-200 dark:border-white/15 bg-grid-subtle transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <SectionHeading
          badge="Curriculum & Domains"
          title="WHAT WE EXPLORE."
          subtitle="A structured technical roadmap focused on high-demand cloud architecture, generative AI, and enterprise security disciplines."
          tag="AWS SBG AIMT"
        />

        {/* 6 Grid-Inspired Rectangular Topic Cells */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {topics.map((topic) => {
            const Icon = topic.icon;
            return (
              <div
                key={topic.code}
                className="bg-white dark:bg-[#1B2230] border border-slate-200 dark:border-white/15 p-6 sm:p-7 relative overflow-hidden group hover:border-[#A855F7]/50 dark:hover:border-white/30 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                {/* Small Accent Square at Top Corner */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 mb-5">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: topic.accent }}
                    />
                    <span className="font-mono text-xs uppercase text-slate-600 dark:text-text-secondary tracking-widest font-bold">
                      Domain {topic.code}
                    </span>
                  </div>
                  <Icon className="w-5 h-5 text-slate-400 dark:text-white/50 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
                </div>

                {/* Content */}
                <div className="space-y-3">
                  <h3 className="font-mono font-bold text-lg text-slate-900 dark:text-white uppercase tracking-tight group-hover:text-[#A855F7] transition-colors">
                    {topic.title}
                  </h3>
                  <p className="text-slate-600 dark:text-text-secondary text-xs sm:text-sm font-normal leading-relaxed">
                    {topic.desc}
                  </p>
                </div>

                {/* Bottom Border Accent Indicator on Hover */}
                <div
                  className="mt-6 pt-4 border-t border-slate-200 dark:border-white/5 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-text-muted group-hover:text-slate-900 dark:group-hover:text-white transition-colors font-medium"
                >
                  <span className="uppercase tracking-wider text-[11px]">Explore Lab</span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 dark:text-white/30 group-hover:text-[#A855F7] transition-colors" />
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default WhatWeDoSection;
