-- Recreation Station HQ: starting content, taken from the role listing and the
-- emails with Justin (December 2026). Everything here can be edited in the app.
--
-- BEFORE RUNNING: put your and Ayla's real emails just below.
-- Nothing is sent to these addresses. They are only the list of who is allowed
-- to sign in. Justin and Catherine are optional: leave them as null for now and
-- add them later from the Team page when you're ready.

-- Only these people (plus anyone you add later in the Team page) can sign in.

do $$
declare
  ayla_email      text := 'aylaiowens@gmail.com';      -- CHANGE ME
  mike_email      text := 'only.michael.clarke@gmail.com';      -- CHANGE ME
  justin_email    text := null;  -- optional, e.g. 'justin@example.com'
  catherine_email text := null;  -- optional

  ayla uuid; mike uuid; justin uuid; catherine uuid;
  p_jan uuid; p_feb uuid; p_mar uuid; p_season uuid; p_pack uuid;
begin
  -- People ----------------------------------------------------------
  insert into people (email, full_name, role_title, is_admin, on_site_from, on_site_to)
    values (ayla_email, 'Ayla', 'Operations Manager', true, '2027-02-01', '2027-11-15') returning id into ayla;
  insert into people (email, full_name, role_title, is_admin, on_site_from, on_site_to)
    values (mike_email, 'Mike', 'Host, Guest Experience, Garden & Kitchen', true, '2027-02-01', '2027-11-15') returning id into mike;
  if justin_email is not null then
    insert into people (email, full_name, role_title, is_admin, notes)
      values (justin_email, 'Justin', 'Founder, host & creative director', true, 'Family now UK-based; present through preparation and part of the season.') returning id into justin;
  end if;
  if catherine_email is not null then
    insert into people (email, full_name, role_title, is_admin, notes)
      values (catherine_email, 'Catherine', 'Business & finance (remote, Kenya)', false, 'Oversees budgets, financial planning, contracts and the wider commercial side.') returning id into catherine;
  end if;

  -- Areas of ownership ----------------------------------------------
  insert into areas (id, name, lead_id, summary, responsibilities, color, sort) values
  ('operations', 'Operations', ayla,
   'The overall on-site operation: team coordination, planning, administration and how the retreat develops over time.',
   array['Recruitment, onboarding and clear responsibilities for the seasonal team',
         'Operational systems, processes and digital tools',
         'Staff rotas, daily briefings, days off and cover',
         'Arrivals, departures and accommodation changeovers',
         'Planning and coordinating festivals, retreats and programmes',
         'Working with Catherine on budgets and planning',
         'End-of-season pack-down and handover'], '#4a6b4f', 1),
  ('host', 'Host & guest experience', mike,
   'A familiar presence around the village: sharing meals with families, bringing people together, noticing when something isn''t quite right and creating a sense of belonging.',
   array['First point of contact for guests'' everyday questions and concerns',
         'Welcoming families at arrival and seeing them off',
         'Guest feedback and follow-up',
         'Practical setup for festivals and programmes',
         'The guest journey, from before arrival to long after departure'], '#b5603a', 2),
  ('garden', 'Garden', mike,
   'The one-acre vegetable garden and its links to the kitchen, the children and village life. Mike shapes it and recruits and supports a part-time gardener and volunteers.',
   array['Recruit a part-time gardener (local or regional)',
         'Crop plan linked to seasonal menus',
         'Volunteer support system for the gardener',
         'Garden activities with Nature Club and families'], '#6f8f3a', 3),
  ('kitchen', 'Kitchen & food', mike,
   'Kitchen systems set up before the season so service runs smoothly: equipment, menus, suppliers, ordering, budgets and onboarded chefs.',
   array['Kitchen equipment and layout',
         'Seasonal menus',
         'Local suppliers and the ordering system',
         'Chef onboarding, SOPs and consistency when chefs change',
         'Communal meals during February site preparation'], '#c08a2e', 4),
  ('programme', 'Education & programme', ayla,
   'The weekly creative programme, educators and visiting practitioners, run alongside the Lead Educator.',
   array['Weekly creative programme with the Lead Educator',
         'Educator orientation and support',
         'Nature Club',
         'Visiting artists, musicians and practitioners'], '#5b6fa8', 5),
  ('site', 'Site & maintenance', null,
   'Getting the moulinage ready in February and keeping it running: practical projects, volunteers, interiors and outdoor spaces.',
   array['February site preparation projects',
         'Volunteer team for suitable (warm enough!) projects',
         'Maintenance through the season',
         'Interiors and outdoor spaces'], '#7a6a5a', 6),
  ('business', 'Business & finance', catherine,
   'Budgets, financial planning, contracts and the commercial side, led remotely by Catherine.',
   array['Budgets per area', 'Contracts', 'Financial planning'], '#6b5b7a', 7);

  insert into area_members (area_id, person_id) values
    ('operations', mike), ('programme', mike), ('host', ayla);
  if justin is not null then
    insert into area_members (area_id, person_id) values ('business', justin), ('host', justin);
  end if;

  -- Phases ----------------------------------------------------------
  insert into phases (name, starts_on, ends_on, summary, sort) values
   ('January: recruitment, systems and planning', '2027-01-04', '2027-01-31',
    'Working remotely: complete recruitment, onboard remotely, build systems, processes and budgets, prepare the kitchen operation and set the roadmap to opening.', 1)
   returning id into p_jan;
  insert into phases (name, starts_on, ends_on, summary, sort) values
   ('February: getting the site ready', '2027-02-01', '2027-02-28',
    'On site from February 1. Plenty of hands on deck: site projects, volunteers, communal meals, early training and setting the working culture. Expect wood stoves and cold mornings.', 2)
   returning id into p_feb;
  insert into phases (name, starts_on, ends_on, summary, sort) values
   ('March: layering the experience', '2027-03-01', '2027-03-31',
    'Practical prep mostly done. Refine interiors and outdoor spaces, orient educators, train the team and make the experience special.', 3)
   returning id into p_mar;
  insert into phases (name, starts_on, ends_on, summary, sort) values
   ('Season', '2027-04-01', '2027-10-31',
    'Retreats running. Plan quieter periods properly so the team gets real time off.', 4)
   returning id into p_season;
  insert into phases (name, starts_on, ends_on, summary, sort) values
   ('Pack-down and handover', '2027-11-01', '2027-11-15',
    'End-of-season pack-down and operational handover (dates to confirm).', 5)
   returning id into p_pack;

  -- Tasks -----------------------------------------------------------
  insert into tasks (title, details, area_id, phase_id, owner_id, due_date, is_milestone) values
  -- Before Christmas
  ('Agree pay structure with Justin and Catherine', 'Jan/Feb preparation budget, use of the garden, kitchen and maintenance budgets, and whether figures are gross or net.', 'business', null, ayla, '2026-12-23', false),
  ('Confirm accommodation from February', 'In the centre itself or a place in the valley? Private family space agreed in principle.', 'operations', null, mike, '2026-12-23', false),
  ('Give notice to current landlord', 'Once the February 1 move is confirmed.', 'operations', null, mike, '2027-01-02', false),
  -- January
  ('Set up Recreation Station HQ and invite the team', null, 'operations', p_jan, mike, '2027-01-08', false),
  ('Map the existing team, gaps and roles to recruit', null, 'operations', p_jan, ayla, '2027-01-08', false),
  ('Agree the roadmap to opening', 'Milestones from January through the first retreat.', 'operations', p_jan, ayla, '2027-01-15', true),
  ('Write role descriptions and a remote onboarding plan for each person', null, 'operations', p_jan, ayla, '2027-01-22', false),
  ('Outline operational systems and SOPs', 'Briefings, rotas, changeovers, cover arrangements, incident handling.', 'operations', p_jan, ayla, '2027-01-29', false),
  ('Set operating budgets per area with Catherine', null, 'business', p_jan, catherine, '2027-01-29', false),
  ('Complete seasonal team recruitment', null, 'operations', p_jan, ayla, '2027-01-31', true),
  ('Kitchen audit: equipment and layout needs', null, 'kitchen', p_jan, mike, '2027-01-15', false),
  ('Find a cook for February communal meals', null, 'kitchen', p_jan, mike, '2027-01-22', false),
  ('Draft seasonal menus', 'Built around what the garden and local producers can supply.', 'kitchen', p_jan, mike, '2027-01-29', false),
  ('Shortlist local suppliers and set up ordering', null, 'kitchen', p_jan, mike, '2027-01-29', false),
  ('Plan chef rotation and a handover pack for consistency', 'How often do chefs change, and how do we keep the food consistent when they do?', 'kitchen', p_jan, mike, '2027-01-29', false),
  ('Garden survey with Justin: beds, soil, water, tools', null, 'garden', p_jan, mike, '2027-01-15', false),
  ('Draft the crop plan linked to menus', null, 'garden', p_jan, mike, '2027-01-29', false),
  ('Agree the February site project list and coordinator', 'Justin is talking to someone with practical skills who may coordinate site prep.', 'site', p_jan, justin, '2027-01-22', false),
  ('Recruit volunteers for February projects', 'Only projects in spaces warm enough to use.', 'site', p_jan, ayla, '2027-01-29', false),
  -- February
  ('Arrive on site', null, 'operations', p_feb, ayla, '2027-02-01', true),
  ('Recruit the part-time gardener', 'Ideally someone local who knows the climate and where to source things; widen to the region if needed.', 'garden', p_feb, mike, '2027-02-12', false),
  ('Set up the volunteer support system for the garden', null, 'garden', p_feb, mike, '2027-02-19', false),
  ('Start on-site training and working culture sessions', null, 'operations', p_feb, ayla, '2027-02-19', false),
  ('Site readiness checklist: rooms, heating, wood, water', null, 'site', p_feb, mike, '2027-02-26', false),
  -- March
  ('Map the guest journey, from before arrival to after departure', null, 'host', p_mar, mike, '2027-03-05', false),
  ('Draft the weekly creative programme with the Lead Educator', null, 'programme', p_mar, ayla, '2027-03-12', false),
  ('Plan Nature Club', 'Not designed as full-time childcare.', 'programme', p_mar, ayla, '2027-03-12', false),
  ('Educator orientation with the former Waldorf headteacher', 'Dates to confirm.', 'programme', p_mar, ayla, '2027-03-19', false),
  ('Design the arrival and departure welcome routine', null, 'host', p_mar, mike, '2027-03-19', false),
  ('Refine interiors and outdoor spaces', 'With the visiting creative; check brand partnerships.', 'site', p_mar, justin, '2027-03-26', false),
  ('Set up the guest feedback loop', null, 'host', p_mar, mike, '2027-03-26', false),
  ('Full team training week', null, 'operations', p_mar, ayla, '2027-03-26', false),
  -- Season and after
  ('First retreat (date to confirm)', null, 'operations', p_season, ayla, '2027-04-01', true),
  ('Plan quieter periods and a family week away', null, 'operations', p_season, ayla, '2027-04-30', false),
  ('End-of-season pack-down and handover', null, 'operations', p_pack, ayla, '2027-11-15', true);

  -- Onboarding checklist --------------------------------------------
  insert into onboarding_items (area_id, title, sort) values
   (null, 'Read the Recreation Nation philosophy and guest journey', 1),
   (null, 'Sign contract and share right-to-work documents', 2),
   (null, 'Sign in to Recreation Station and fill in your profile', 3),
   (null, 'Site tour: rooms, fire safety, first aid kit, water and heating', 4),
   (null, 'Meet your area lead and agree your first two weeks', 5),
   ('kitchen', 'Read the kitchen SOPs and allergy procedure', 1),
   ('kitchen', 'Walk through suppliers and the ordering schedule', 2),
   ('kitchen', 'Cook a trial service with the outgoing chef', 3),
   ('garden', 'Garden walk: zones, tools, watering and compost', 1),
   ('garden', 'Review this month''s crop plan and jobs', 2),
   ('programme', 'Orientation session on the weekly programme', 1),
   ('programme', 'Safeguarding briefing', 2);

  -- Garden: placeholder zones and a starter crop plan ---------------
  insert into garden_beds (name, location, size, notes, sort) values
   ('Zone A (rename me)', null, null, 'Placeholder until the January garden survey.', 1),
   ('Zone B (rename me)', null, null, null, 2),
   ('Zone C (rename me)', null, null, null, 3),
   ('Herb and children''s beds', null, null, 'For Nature Club and family activities.', 4);

  insert into garden_plantings (crop, sow_month, plant_out_month, harvest_from_month, harvest_to_month, notes) values
   ('Garlic', 10, null, 6, 7, 'Planted the previous autumn, if any was.'),
   ('Peas', 3, null, 5, 6, null),
   ('Radish', 3, null, 4, 6, 'Quick win for children.'),
   ('Salad leaves', 3, 4, 5, 10, 'Succession sow every 3 weeks.'),
   ('Potatoes', 4, null, 7, 9, null),
   ('Tomatoes', 3, 5, 7, 9, 'Start under cover; mountain nights are cold until May.'),
   ('Courgettes', 4, 5, 7, 9, null),
   ('Basil and herbs', 4, 5, 6, 9, null),
   ('Chard', 4, 5, 6, 10, null),
   ('Dwarf beans', 5, null, 7, 9, null),
   ('Squash', 4, 5, 9, 10, 'Stores well for autumn menus.'),
   ('Kale', 5, 6, 9, 11, null),
   ('Strawberries', null, null, 5, 6, 'Existing plants?');

  -- Starter docs ----------------------------------------------------
  insert into docs (title, kind, area_id, body) values
  ('How we work together', 'guide', 'operations',
'Everyone has an area they own, and understands how it connects to the whole experience.

Ayla holds the overall operational picture: planning, recruitment, onboarding, systems and coordination, working closely with Catherine.
Mike is the host: a familiar presence among families. He also owns the systems, suppliers and people for the garden and kitchen.
Justin is founder, part-time host and creative director.
Catherine (remote) oversees budgets, financial planning, contracts and the commercial side.

People are trusted to make decisions within their areas. Ask for help early; help each other often.'),
  ('Daily briefing template', 'sop', 'operations',
'1. Today''s guests: arrivals, departures, special needs, allergies
2. Programme: activities, who leads, spaces needed
3. Kitchen: menus, deliveries, numbers
4. Garden: jobs, harvest for the kitchen
5. Site: maintenance issues, changeovers
6. Team: who''s off, cover arrangements
7. Anything not quite right?'),
  ('Chef handover pack (outline)', 'sop', 'kitchen',
'- Kitchen layout and equipment notes
- Current menus and recipes
- Suppliers, order days and lead times
- Allergy and dietary procedure
- Budget per guest per day
- What the garden is producing this month
- Cleaning and closing checklist');
end $$;
