--
-- PostgreSQL database dump
--

\restrict H1tNbvXDVtUqQV0upSI681GSFIf70oKMFcJEyYm6fxfPYT2epPPedgUrPi6uME4

-- Dumped from database version 16.14 (Homebrew)
-- Dumped by pg_dump version 16.14 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: course_status; Type: TYPE; Schema: public; Owner: deshanthamasha
--

CREATE TYPE public.course_status AS ENUM (
    'draft',
    'publish'
);


ALTER TYPE public.course_status OWNER TO deshanthamasha;

--
-- Name: lesson_attachment_type; Type: TYPE; Schema: public; Owner: deshanthamasha
--

CREATE TYPE public.lesson_attachment_type AS ENUM (
    'none',
    'pdf',
    'link'
);


ALTER TYPE public.lesson_attachment_type OWNER TO deshanthamasha;

--
-- Name: user_role; Type: TYPE; Schema: public; Owner: deshanthamasha
--

CREATE TYPE public.user_role AS ENUM (
    'admin',
    'student'
);


ALTER TYPE public.user_role OWNER TO deshanthamasha;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: announcements; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.announcements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.announcements OWNER TO deshanthamasha;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.categories OWNER TO deshanthamasha;

--
-- Name: course_categories; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.course_categories (
    course_id uuid NOT NULL,
    category_id uuid NOT NULL
);


ALTER TABLE public.course_categories OWNER TO deshanthamasha;

--
-- Name: courses; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    status public.course_status DEFAULT 'draft'::public.course_status NOT NULL,
    excerpt text DEFAULT ''::text NOT NULL,
    content text DEFAULT ''::text NOT NULL,
    thumbnail text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    featured_image text,
    certificate_image text
);


ALTER TABLE public.courses OWNER TO deshanthamasha;

--
-- Name: lesson_progress; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.lesson_progress (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    lesson_id uuid NOT NULL,
    position_seconds integer DEFAULT 0 NOT NULL,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.lesson_progress OWNER TO deshanthamasha;

--
-- Name: lessons; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.lessons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid NOT NULL,
    title text NOT NULL,
    featured_image text NOT NULL,
    video_id text NOT NULL,
    attachment_type public.lesson_attachment_type DEFAULT 'none'::public.lesson_attachment_type NOT NULL,
    attachment_pdf_path text,
    attachment_link_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT attachment_matches_type CHECK ((((attachment_type = 'none'::public.lesson_attachment_type) AND (attachment_pdf_path IS NULL) AND (attachment_link_url IS NULL)) OR ((attachment_type = 'pdf'::public.lesson_attachment_type) AND (attachment_pdf_path IS NOT NULL) AND (attachment_link_url IS NULL)) OR ((attachment_type = 'link'::public.lesson_attachment_type) AND (attachment_link_url IS NOT NULL) AND (attachment_pdf_path IS NULL))))
);


ALTER TABLE public.lessons OWNER TO deshanthamasha;

--
-- Name: pricing_packages; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.pricing_packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    original_price_cents integer NOT NULL,
    discounted_price_cents integer,
    currency text DEFAULT 'LKR'::text NOT NULL,
    badge_text text,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.pricing_packages OWNER TO deshanthamasha;

--
-- Name: prompt_collection_items; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.prompt_collection_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    category text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.prompt_collection_items OWNER TO deshanthamasha;

--
-- Name: schema_migrations; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.schema_migrations (
    name text NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.schema_migrations OWNER TO deshanthamasha;

--
-- Name: users; Type: TABLE; Schema: public; Owner: deshanthamasha
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    role public.user_role DEFAULT 'student'::public.user_role NOT NULL,
    name text NOT NULL,
    current_session_id uuid,
    failed_login_attempts integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO deshanthamasha;

--
-- Data for Name: announcements; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.announcements (id, title, body, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.categories (id, name, slug, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: course_categories; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.course_categories (course_id, category_id) FROM stdin;
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.courses (id, title, slug, status, excerpt, content, thumbnail, created_at, updated_at, featured_image, certificate_image) FROM stdin;
1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Ai Character Video Generation Mater Course	ai-character-video-generation-mater-course	publish			\N	2026-08-10 01:16:03.964658+05:30	2026-08-11 00:04:29.197113+05:30	/uploads/images/6fee3365-31e6-4593-a8b1-0f132c0be4ac.png	/uploads/images/a78a5717-0199-4a1a-ab85-c3c1808bd796.png
1f2d89e8-70c4-47a3-b9f3-35345d6d3189	Facebook වලින් සල්ලි හොයන්නේ කොහොමද? 💰	facebook	publish			\N	2026-08-11 00:10:35.161393+05:30	2026-08-11 00:10:35.161393+05:30	/uploads/images/d7f94d38-d630-4e5e-8937-a25850a78dfb.png	\N
21704cb6-64dc-4fc4-85eb-84fb33b89cf1	TikTok වලින් Earn කරන්නේ කොහොමද? 💰	tiktok-earn	publish			\N	2026-08-11 00:12:15.119728+05:30	2026-08-11 00:12:15.119728+05:30	/uploads/images/ed4ebcc9-ccd0-49d7-a797-8dffe199472c.png	\N
2a6d59c5-40c4-4ef1-9220-cc5cecaabc4c	AI Master Prompt එකෙන් ඕනෑම Story Video එකක් හදමු 🔥	ai-master-prompt-story-video	publish			\N	2026-08-11 00:13:17.374915+05:30	2026-08-11 00:13:17.374915+05:30	/uploads/images/a424d6b6-a9d1-4508-b952-5502c2261601.png	\N
\.


--
-- Data for Name: lesson_progress; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.lesson_progress (id, user_id, lesson_id, position_seconds, completed_at, created_at, updated_at) FROM stdin;
2f7ec2d1-c613-47c1-a887-ee048ea26732	48f9a2fb-884a-4b93-bcb0-cf107caa8077	e5f106dd-7d26-479f-b6de-fad366638eac	143	2026-08-10 03:45:58.065669+05:30	2026-08-10 02:50:06.982018+05:30	2026-08-10 17:51:33.489032+05:30
\.


--
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.lessons (id, course_id, title, featured_image, video_id, attachment_type, attachment_pdf_path, attachment_link_url, sort_order, created_at, updated_at) FROM stdin;
e5f106dd-7d26-479f-b6de-fad366638eac	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Course Introduction & Overview	/uploads/images/90ff1897-7ced-4ae8-8caf-afa9617de57f.webp	xPBKTyWLdIM	pdf	/uploads/pdfs/f1982b78-7741-492b-a01d-0f5ffbeee7b8.pdf	\N	0	2026-08-10 02:49:26.216481+05:30	2026-08-10 02:49:26.216481+05:30
3d8a8b4d-4d6b-4a7c-89b9-6894385e2ea3	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Basic Prompting Techniques & Simple Image Generati	/uploads/images/e70696db-807b-4dbd-8635-0d1db99f72bf.webp	6rxd0M63Chk	pdf	/uploads/pdfs/e8dd79a2-afbd-495f-9a39-cb5e13bcdcaf.pdf	\N	1	2026-08-10 18:04:15.612453+05:30	2026-08-10 18:04:15.612453+05:30
9d7aae13-ff83-4442-8b65-a3793ff573ac	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	AI Face Referencing – Fundamentals	/uploads/images/0af6ef3a-451f-4fa0-a997-f07b8cd4170f.webp	wYrYVqX06jQ	pdf	/uploads/pdfs/b2f52a40-8e23-40f4-9dc1-757b14598962.pdf	\N	2	2026-08-10 18:10:01.268489+05:30	2026-08-10 18:10:01.268489+05:30
6fce0834-7df2-470c-8f85-2e9b55852624	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Ultra Realistic Video Generation Free Methods	/uploads/images/bbbacf19-58b9-44fa-a8c1-a32163c61b56.webp	KEvaKm1hKmE	none	\N	\N	3	2026-08-10 18:11:00.912792+05:30	2026-08-10 18:11:00.912792+05:30
89b316bf-7354-45c3-8fe4-e678e665b141	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Video Editing for Beginners using CapCut	/uploads/images/e95643dc-52f8-4297-8610-66e65287838b.webp	f3LD-qVfRb4	none	\N	\N	4	2026-08-10 18:11:56.449251+05:30	2026-08-10 18:11:56.449251+05:30
46f71d2e-f16e-4bb0-b598-a9edcccf7ba1	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Advanced Prompting & Sinhala Speaking Character	/uploads/images/2e2a3e32-4501-4aff-9387-5c29907ed17c.webp	o7t8SLe9YPE	none	\N	\N	5	2026-08-10 18:12:35.244527+05:30	2026-08-10 18:12:35.244527+05:30
9bad4605-715b-41f3-af82-6e9bc845b250	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Introduction to Veo 3	/uploads/images/ecca7c02-b32c-4257-89b0-3f7edb56043b.webp	551aM166ACs	none	\N	\N	6	2026-08-10 18:14:01.216216+05:30	2026-08-10 18:14:01.216216+05:30
d45dafed-0982-45d6-9148-5960b0fec014	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Character Consistency – Prompt Structure & Charact	/uploads/images/9a93d70c-8b75-4592-9f0c-c817d6568799.webp	2Eez-eMZ86M	none	\N	\N	7	2026-08-10 18:14:35.039129+05:30	2026-08-10 18:14:35.039129+05:30
b42c93fc-4045-4067-9d3e-21303a412904	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Creating Sinhala Speaking  Character Video	/uploads/images/22cd54b4-fc41-4279-9767-305947248331.webp	bE63ZVRW1j0	none	\N	\N	8	2026-08-10 18:15:22.033032+05:30	2026-08-10 18:15:22.033032+05:30
41dca0b9-769e-4b5c-adc8-9275f68a5327	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	JSON Prompt Structure for Character Generation	/uploads/images/2608c822-a943-458b-99d8-f583743ed661.webp	Wdki1qeP7EI	none	\N	\N	9	2026-08-10 18:16:02.600022+05:30	2026-08-10 18:16:02.600022+05:30
dc928e39-c87d-474e-bd74-6f92738058cc	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	Image to Video Workflow for Character Consistency	/uploads/images/3d70c5a8-43be-4283-96d4-ae941e7c84c3.webp	vsMATsVBxUI	none	\N	\N	10	2026-08-10 18:16:46.542268+05:30	2026-08-10 18:16:46.542268+05:30
bb81d3a4-bbc8-4d21-b8cd-c1ec26590059	1d4c9f21-fcdb-4aec-b3e1-8d4d56a7e111	A to Z Live Character Video Generation Complete Workflow	/uploads/images/012185d9-8f8c-44f0-ac2a-3ea1dde25855.webp	PyZQAD-Y8gU	pdf	/uploads/pdfs/eb036683-914e-4049-86c0-0bd5b8144d92.pdf	\N	11	2026-08-10 18:17:51.192209+05:30	2026-08-10 18:17:51.192209+05:30
dd17c9c9-3c47-4235-85fd-f6c6ba67ed21	1f2d89e8-70c4-47a3-b9f3-35345d6d3189	Facebook වලින් සල්ලි හොයන්නේ කොහොමද? 💰 | Facebook Monetization Sinhala Tutorial 2026 	/uploads/images/5ae51019-93d2-4bf8-b44f-f790014df204.png	Opph7Mmnee4	none	\N	\N	0	2026-08-11 00:11:39.028768+05:30	2026-08-11 00:11:39.028768+05:30
b7122393-f8e9-4034-9aa9-1d0e7159bd26	21704cb6-64dc-4fc4-85eb-84fb33b89cf1	TikTok වලින් Earn කරන්නේ කොහොමද? 💰	/uploads/images/475ce401-3e63-4aba-bc5c-cab54091b5c1.png	tttxd2CvjoQ	none	\N	\N	0	2026-08-11 00:12:40.861603+05:30	2026-08-11 00:12:40.861603+05:30
7df483a9-1ec9-4fe3-8bdc-18e25c8f0a3d	2a6d59c5-40c4-4ef1-9220-cc5cecaabc4c	AI Master Prompt එකෙන් ඕනෑම Story Video එකක් හදමු 🔥	/uploads/images/baf127ad-6f7d-43c5-933e-f1e660319704.png	ozbVK2ScWk4	none	\N	\N	0	2026-08-11 00:13:45.50961+05:30	2026-08-11 00:13:45.50961+05:30
\.


--
-- Data for Name: pricing_packages; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.pricing_packages (id, name, original_price_cents, discounted_price_cents, currency, badge_text, is_active, sort_order, created_at, updated_at) FROM stdin;
0d6ddec8-c02d-462d-82f4-cb7cdee11d52	All-in-One Package	500000	400000	LKR	Limited Time Offer	t	0	2026-08-09 22:41:47.433719+05:30	2026-08-09 22:41:47.433719+05:30
\.


--
-- Data for Name: prompt_collection_items; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.prompt_collection_items (id, title, content, category, sort_order, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: schema_migrations; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.schema_migrations (name, applied_at) FROM stdin;
001_users.sql	2026-08-09 22:41:39.646994+05:30
002_pricing_packages.sql	2026-08-09 22:41:39.660323+05:30
003_announcements.sql	2026-08-09 22:41:39.666873+05:30
004_prompt_collection.sql	2026-08-09 22:41:39.67158+05:30
005_course_progress.sql	2026-08-09 23:03:19.281742+05:30
006_categories.sql	2026-08-10 00:34:29.881596+05:30
007_courses.sql	2026-08-10 00:34:29.914004+05:30
008_course_categories.sql	2026-08-10 00:34:29.926196+05:30
009_course_progress_course_fk.sql	2026-08-10 00:34:29.934472+05:30
010_lessons.sql	2026-08-10 01:41:28.326083+05:30
011_lesson_progress.sql	2026-08-10 01:41:28.372431+05:30
012_drop_course_video_id.sql	2026-08-10 01:41:28.390607+05:30
013_course_featured_image.sql	2026-08-10 03:11:57.585492+05:30
014_course_certificate_image.sql	2026-08-10 03:42:16.304762+05:30
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: deshanthamasha
--

COPY public.users (id, email, password_hash, role, name, current_session_id, failed_login_attempts, locked_until, created_at, updated_at) FROM stdin;
c9ee5842-7121-472f-bd4c-02270e315a23	lknexora@gmail.com	$2a$12$5ygnxItv3PNjNX8N/gLz9e0yf0H/Wb3pvapARip5y6yy.Up1cmgTa	student	Nexora	\N	0	\N	2026-08-10 00:59:40.809312+05:30	2026-08-10 00:59:40.809312+05:30
48f9a2fb-884a-4b93-bcb0-cf107caa8077	admin@aigateacademy.com	$2a$12$bbLOnmUcvm8/RHGh0.K7Jun0d8TK8zCt.5EEcm1CZrpLUFTFW8U26	admin	AiGate Admin	\N	0	\N	2026-08-09 22:41:47.429533+05:30	2026-08-10 17:58:12.650853+05:30
431532b9-93f9-4c37-af0e-afd0191decb1	deshanchandee@gmail.com	$2a$12$wfB7EUzb0njfqwCpOZgpzet.bVfWby046rPpX0TSvhueEciOkMx0i	admin	Deshan	eacf694c-4c3c-4b2e-b76a-b976ba66fc6a	0	\N	2026-08-10 00:59:20.271586+05:30	2026-08-10 17:58:15.495837+05:30
64d0e6d1-d8ca-4a83-8233-3e7ebf878640	e2e-test-student@aigateacademy.com	$2a$12$Z9izXu3wW0WiMAkg5pE4pOy/Vi3Jn2Hs7l6yFPSsgsYUv8M/pAg5e	student	E2E Test Student	e978e666-7806-4628-8eb8-fcb12ffd0ac3	0	\N	2026-08-10 02:03:58.197948+05:30	2026-08-10 02:04:31.518205+05:30
\.


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: categories categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_slug_key UNIQUE (slug);


--
-- Name: course_categories course_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.course_categories
    ADD CONSTRAINT course_categories_pkey PRIMARY KEY (course_id, category_id);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- Name: courses courses_slug_key; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_slug_key UNIQUE (slug);


--
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (id);


--
-- Name: lesson_progress lesson_progress_user_id_lesson_id_key; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_user_id_lesson_id_key UNIQUE (user_id, lesson_id);


--
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (id);


--
-- Name: pricing_packages pricing_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.pricing_packages
    ADD CONSTRAINT pricing_packages_pkey PRIMARY KEY (id);


--
-- Name: prompt_collection_items prompt_collection_items_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.prompt_collection_items
    ADD CONSTRAINT prompt_collection_items_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (name);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_courses_status; Type: INDEX; Schema: public; Owner: deshanthamasha
--

CREATE INDEX idx_courses_status ON public.courses USING btree (status);


--
-- Name: idx_lessons_course_id; Type: INDEX; Schema: public; Owner: deshanthamasha
--

CREATE INDEX idx_lessons_course_id ON public.lessons USING btree (course_id, sort_order);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: deshanthamasha
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: course_categories course_categories_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.course_categories
    ADD CONSTRAINT course_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;


--
-- Name: course_categories course_categories_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.course_categories
    ADD CONSTRAINT course_categories_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: lesson_progress lesson_progress_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: lesson_progress lesson_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: lessons lessons_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: deshanthamasha
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict H1tNbvXDVtUqQV0upSI681GSFIf70oKMFcJEyYm6fxfPYT2epPPedgUrPi6uME4

