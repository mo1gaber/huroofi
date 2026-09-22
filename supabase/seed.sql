-- ============================================================
-- Seed Data for Arabic Language Center for Chinese Speakers
-- Run AFTER 001_initial_schema.sql AND 002_financial_tables.sql
-- ============================================================

-- Arabic Language Proficiency Levels (Classes)
INSERT INTO public.classes (name, description) VALUES
  ('Beginner (مبتدئ)', 'A1–A2: Arabic alphabet, basic vocabulary and simple phrases for absolute beginners (初学者)'),
  ('Intermediate (متوسط)', 'B1–B2: Reading, writing, conversational Arabic and core grammar (中级)'),
  ('Advanced (متقدم)', 'C1–C2: Academic Arabic, advanced writing, media & literature (高级)'),
  ('Intensive Spoken (محادثة مكثفة)', 'Focused conversational track — Egyptian Spoken Arabic for daily communication (口语强化)');

-- Arabic Language Core Subjects
INSERT INTO public.subjects (name, code, description) VALUES
  ('Modern Standard Arabic (الفصحى)', 'MSA-101', 'Modern Standard Arabic (MSA / الفصحى) — Writing, reading, grammar and formal communication.'),
  ('Egyptian Spoken Arabic (العامية)', 'ECA-101', 'Egyptian Colloquial Arabic (ECA / العامية المصرية) — Daily conversation and dialect phonetics with Pinyin bridges.'),
  ('Arabic Phonetics & Script (الأصوات والكتابة)', 'APH-101', 'Arabic alphabet, pronunciation rules, handwriting, and phonetic mapping for Chinese native speakers.'),
  ('Arabic Reading & Comprehension (القراءة والفهم)', 'ARC-201', 'Structured reading texts, vocabulary expansion, comprehension exercises and bilingual annotated passages.'),
  ('Arabic Grammar (النحو والصرف)', 'AGR-201', 'Classical Arabic grammar, verb conjugation, sentence structure and morphology.'),
  ('Business Arabic (العربية للأعمال)', 'BAR-301', 'Professional Arabic for trade, commerce and business communication tailored for Sino-Arab contexts.');
