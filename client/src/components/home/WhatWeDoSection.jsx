import React from 'react';
import { Cloud, Cpu, ShieldCheck, BarChart3, Wrench, Video, GraduationCap, Users } from 'lucide-react';

export const WhatWeDoSection = () => {
  const cards = [
    {
      title: 'AWS & Cloud Computing',
      desc: 'Master global infrastructure, EC2 compute instances, S3 object storage, VPC networking, and serverless architectures.',
      icon: Cloud,
      color: '#6325E8',
      textColor: 'text-white'
    },
    {
      title: 'Artificial Intelligence',
      desc: 'Deploy Generative AI models, explore Amazon Bedrock foundation models, prompt engineering, and machine learning pipelines.',
      icon: Cpu,
      color: '#B7FF26',
      textColor: 'text-[#17131F]'
    },
    {
      title: 'Cloud Security',
      desc: 'Learn Zero-Trust defense, IAM least-privilege policies, AWS WAF, encryption in transit and rest, and compliance guardrails.',
      icon: ShieldCheck,
      color: '#FFD329',
      textColor: 'text-[#17131F]'
    },
    {
      title: 'Business Analytics',
      desc: 'Harness big data with Amazon Athena, Redshift, and QuickSight to build scalable real-time business intelligence dashboards.',
      icon: BarChart3,
      color: '#17131F',
      textColor: 'text-white'
    },
    {
      title: 'Hands-on Workshops',
      desc: 'Step-by-step practical labs building and launching actual projects with industry mentors and AWS cloud engineers.',
      icon: Wrench,
      color: '#B7FF26',
      textColor: 'text-[#17131F]'
    },
    {
      title: 'Technical Sessions',
      desc: 'Deep-dive masterclasses covering serverless microservices, containerization with ECS/EKS, and CI/CD pipelines.',
      icon: Video,
      color: '#6325E8',
      textColor: 'text-white'
    },
    {
      title: 'Practical Learning',
      desc: 'Move beyond theory by writing Infrastructure as Code (IaC), AWS CDK scripts, and automating cloud deployments.',
      icon: GraduationCap,
      color: '#FFD329',
      textColor: 'text-[#17131F]'
    },
    {
      title: 'Community Collaboration',
      desc: 'Connect with fellow student builders, participate in hackathons, and collaborate on real campus tech solutions.',
      icon: Users,
      color: '#17131F',
      textColor: 'text-white'
    }
  ];

  return (
    <section className="py-20 bg-[#FFFEFA] border-b-[3px] border-[#17131F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
          <div className="inline-block bg-[#B7FF26] text-[#17131F] border-2 border-[#17131F] px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_0px_#17131F]">
            ★ Community Focus Areas
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl text-[#17131F]">
            What We Explore & Build Together
          </h2>
          <p className="text-gray-600 text-sm font-semibold">
            Empowering students at AIMT Lucknow with real-world engineering domains and cloud capabilities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="bg-white border-[3px] border-[#17131F] rounded-2xl p-6 shadow-[5px_5px_0px_0px_#17131F] hover:translate-y-[-4px] hover:shadow-[7px_7px_0px_0px_#17131F] transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className="w-12 h-12 rounded-xl border-2 border-[#17131F] shadow-[2px_2px_0px_0px_#17131F] flex items-center justify-center mb-4"
                    style={{ backgroundColor: card.color }}
                  >
                    <Icon className={`w-6 h-6 ${card.textColor}`} />
                  </div>
                  <h3 className="font-display font-black text-lg text-[#17131F] mb-2">
                    {card.title}
                  </h3>
                  <p className="text-gray-600 text-xs leading-relaxed font-medium">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-[11px] font-bold text-[#6325E8]">
                  <span>Explore Domain →</span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
