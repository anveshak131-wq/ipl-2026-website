'use client';

import { motion } from 'framer-motion';
import { Twitter, Facebook, Instagram, Youtube, Globe, ExternalLink } from 'lucide-react';

interface SocialMediaLinksProps {
  team: {
    id: string;
    shortName: string;
    name: string;
  };
  primaryColor: string;
}

interface TeamSocialSet {
  twitter: string;
  facebook: string;
  instagram: string;
  youtube: string;
  website: string;
}

const TEAM_SOCIAL_LINKS_BY_SHORT: Record<string, TeamSocialSet> = {
  RCB: {
    twitter: 'https://twitter.com/RCBTweets',
    facebook: 'https://www.facebook.com/RoyalChallengersBangalore',
    instagram: 'https://www.instagram.com/royalchallengers.bengaluru',
    youtube: 'https://www.youtube.com/c/RCBTweets',
    website: 'https://www.royalchallengers.com',
  },
  MI: {
    twitter: 'https://twitter.com/mipaltan',
    facebook: 'https://www.facebook.com/MumbaiIndians',
    instagram: 'https://www.instagram.com/mumbaiindians',
    youtube: 'https://www.youtube.com/c/MumbaiIndians',
    website: 'https://www.mumbaiindians.com',
  },
  CSK: {
    twitter: 'https://twitter.com/ChennaiIPL',
    facebook: 'https://www.facebook.com/TheChennaiSuperKings',
    instagram: 'https://www.instagram.com/chennaiipl',
    youtube: 'https://www.youtube.com/c/chennaisuperkings',
    website: 'https://www.chennaisuperkings.com',
  },
  KKR: {
    twitter: 'https://twitter.com/KKRiders',
    facebook: 'https://www.facebook.com/KolkataKnightRiders',
    instagram: 'https://www.instagram.com/kkriders',
    youtube: 'https://www.youtube.com/user/KolkataKnightRiders',
    website: 'https://www.kkr.in',
  },
  SRH: {
    twitter: 'https://twitter.com/SunRisers',
    facebook: 'https://www.facebook.com/SunRisersHyderabad',
    instagram: 'https://www.instagram.com/sunrisershyd',
    youtube: 'https://www.youtube.com/c/SunRisersHyderabad',
    website: 'https://www.sunrisershyderabad.in',
  },
  DC: {
    twitter: 'https://twitter.com/DelhiCapitals',
    facebook: 'https://www.facebook.com/DelhiCapitalsOfficial',
    instagram: 'https://www.instagram.com/delhicapitals',
    youtube: 'https://www.youtube.com/c/DelhiCapitalsOfficial',
    website: 'https://www.delhicapitals.in',
  },
  GT: {
    twitter: 'https://twitter.com/gujarat_titans',
    facebook: 'https://www.facebook.com/GujaratTitans',
    instagram: 'https://www.instagram.com/gujarat_titans',
    youtube: 'https://www.youtube.com/@gujarattitans',
    website: 'https://www.gujarattitansipl.com',
  },
  LSG: {
    twitter: 'https://twitter.com/LucknowIPL',
    facebook: 'https://www.facebook.com/LucknowSuperGiants',
    instagram: 'https://www.instagram.com/lucknowsupergiants',
    youtube: 'https://www.youtube.com/@LucknowSuperGiants',
    website: 'https://www.lucknowsupergiants.in',
  },
  PBKS: {
    twitter: 'https://twitter.com/PunjabKingsIPL',
    facebook: 'https://www.facebook.com/PunjabKingsIPL',
    instagram: 'https://www.instagram.com/punjabkingsipl',
    youtube: 'https://www.youtube.com/c/punjabkings',
    website: 'https://www.punjabkingsipl.in',
  },
  RR: {
    twitter: 'https://twitter.com/rajasthanroyals',
    facebook: 'https://www.facebook.com/RajasthanRoyals',
    instagram: 'https://www.instagram.com/rajasthanroyals',
    youtube: 'https://www.youtube.com/@rajasthanroyals',
    website: 'https://www.rajasthanroyals.com',
  },
  GG: {
    twitter: 'https://twitter.com/Giant_Cricket',
    facebook: 'https://www.facebook.com/GujaratGiants',
    instagram: 'https://www.instagram.com/giantscricket',
    youtube: 'https://www.youtube.com/@GujaratGiants',
    website: 'https://www.wplt20.com',
  },
  UPW: {
    twitter: 'https://twitter.com/UPWarriorz',
    facebook: 'https://www.facebook.com/UPWarriorz',
    instagram: 'https://www.instagram.com/upwarriorz',
    youtube: 'https://www.youtube.com/@UPWarriorz',
    website: 'https://www.wplt20.com',
  },
};

function getSocialLinks(team: SocialMediaLinksProps['team']): TeamSocialSet {
  const shortUpper = String(team.shortName || '').trim().toUpperCase();
  const baseShort = shortUpper.replace(/-W$/i, '');

  if (TEAM_SOCIAL_LINKS_BY_SHORT[shortUpper]) {
    return TEAM_SOCIAL_LINKS_BY_SHORT[shortUpper];
  }
  if (TEAM_SOCIAL_LINKS_BY_SHORT[baseShort]) {
    return TEAM_SOCIAL_LINKS_BY_SHORT[baseShort];
  }

  return {
    twitter: 'https://twitter.com/IPL',
    facebook: 'https://www.facebook.com/IPL',
    instagram: 'https://www.instagram.com/iplt20',
    youtube: 'https://www.youtube.com/@IPL',
    website: 'https://www.iplt20.com',
  };
}

export default function SocialMediaLinks({ team, primaryColor }: SocialMediaLinksProps) {
  const links = getSocialLinks(team);

  const socialPlatforms = [
    { name: 'X / Twitter', icon: Twitter, url: links.twitter, color: '#1DA1F2' },
    { name: 'Facebook', icon: Facebook, url: links.facebook, color: '#1877F2' },
    { name: 'Instagram', icon: Instagram, url: links.instagram, color: '#E4405F' },
    { name: 'YouTube', icon: Youtube, url: links.youtube, color: '#FF0000' },
    { name: 'Official Site', icon: Globe, url: links.website, color: primaryColor },
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-white flex items-center gap-2">
        <Globe className="w-5 h-5" style={{ color: primaryColor }} />
        Follow {team.shortName}
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {socialPlatforms.map((platform, index) => {
          const Icon = platform.icon;
          return (
            <motion.a
              key={platform.name}
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.06 }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="relative p-4 rounded-xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-md border border-white/20 hover:border-white/40 transition-all duration-300 group"
              style={{
                boxShadow: `0 0 20px ${platform.color}20`,
              }}
            >
              <div className="flex flex-col items-center gap-2">
                <Icon
                  className="w-6 h-6"
                  style={{ color: platform.color }}
                />
                <span className="text-xs font-semibold text-white text-center">{platform.name}</span>
                <ExternalLink className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <motion.div
                className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity"
                style={{ backgroundColor: platform.color }}
              />
            </motion.a>
          );
        })}
      </div>
    </div>
  );
}
