import { PersonalInfo, SkillsData, SkillCategory, CustomContactField } from '../types';

export interface ContactDisplayItem {
  id: string;
  key: string;
  label: string;
  value: string;
  isCustom?: boolean;
}

export function getVisibleContactItems(personalInfo: PersonalInfo): ContactDisplayItem[] {
  const visible = personalInfo.visibleFields || {};
  const items: ContactDisplayItem[] = [];

  if (personalInfo.phone && visible.phone !== false) {
    items.push({ id: 'phone', key: 'phone', label: 'Phone', value: personalInfo.phone });
  }
  if (personalInfo.email && visible.email !== false) {
    items.push({ id: 'email', key: 'email', label: 'Email', value: personalInfo.email });
  }
  if (personalInfo.location && visible.location !== false) {
    items.push({ id: 'location', key: 'location', label: 'Location', value: personalInfo.location });
  }
  if (personalInfo.linkedin && visible.linkedin !== false) {
    items.push({ id: 'linkedin', key: 'linkedin', label: 'LinkedIn', value: personalInfo.linkedin });
  }
  if (personalInfo.github && visible.github !== false) {
    items.push({ id: 'github', key: 'github', label: 'GitHub', value: personalInfo.github });
  }
  if (personalInfo.website && visible.website !== false) {
    items.push({ id: 'website', key: 'website', label: 'Website/Portfolio', value: personalInfo.website });
  }

  // Custom fields
  if (personalInfo.customFields && personalInfo.customFields.length > 0) {
    personalInfo.customFields.forEach((cf) => {
      if (cf.value && cf.visible !== false) {
        items.push({
          id: cf.id,
          key: cf.id,
          label: cf.label || 'Contact Detail',
          value: cf.value,
          isCustom: true
        });
      }
    });
  }

  return items;
}

export function getEffectiveSkillCategories(skills: SkillsData): SkillCategory[] {
  if (skills.categories && skills.categories.length > 0) {
    return skills.categories;
  }

  const defaults: SkillCategory[] = [];
  if (skills.hardSkills && skills.hardSkills.length > 0) {
    defaults.push({ id: 'cat-hard', name: 'Languages & Core Competencies', skills: skills.hardSkills });
  }
  if (skills.toolsAndFrameworks && skills.toolsAndFrameworks.length > 0) {
    defaults.push({ id: 'cat-tools', name: 'Frameworks/Libraries & Tools', skills: skills.toolsAndFrameworks });
  }
  if (skills.softSkills && skills.softSkills.length > 0) {
    defaults.push({ id: 'cat-soft', name: 'Methodologies & Soft Skills', skills: skills.softSkills });
  }
  if (skills.languages && skills.languages.length > 0) {
    defaults.push({ id: 'cat-lang', name: 'Languages', skills: skills.languages });
  }
  return defaults;
}
