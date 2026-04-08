import pg from 'pg';

async function setup() {
  const { Pool } = pg;
  const config = {
    user: 'postgres.pdctmvsgrjieosrukrmh',
    password: '8247603949@siri',
    host: 'aws-1-ap-southeast-1.pooler.supabase.com',
    port: 5432,
    database: 'postgres',
    ssl: {
      rejectUnauthorized: false
    }
  };
  
  const pool = new Pool(config);
  try {
    console.log("Creating tables...");
    
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'enthusiast'
      );
    `);
    
    // Create monuments table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS monuments (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        built_year TEXT NOT NULL,
        dynasty TEXT NOT NULL,
        style TEXT NOT NULL,
        unesco BOOLEAN DEFAULT false,
        image TEXT,
        description TEXT NOT NULL
      );
    `);

    // Create timeline table (Hibernate style)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS monument_timeline (
        monument_id VARCHAR NOT NULL REFERENCES monuments(id) ON DELETE CASCADE,
        year TEXT,
        event TEXT
      );
    `);

    // Create fun facts table (Hibernate style)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS monument_fun_facts (
        monument_id VARCHAR NOT NULL REFERENCES monuments(id) ON DELETE CASCADE,
        fact TEXT
      );
    `);
    
    console.log("Tables created successfully!");
    
    console.log("Seeding monuments...");
    const monumentsData = [
      {
        name: 'Taj Mahal',
        location: 'Agra, Uttar Pradesh',
        builtYear: '1631',
        dynasty: 'Mughal Empire',
        style: 'Indo-Islamic Architecture',
        unesco: true,
        image: '/assets/images/taj-mahal.png',
        description: 'An ivory-white marble mausoleum on the right bank of the river Yamuna, universally admired as a masterpiece of world heritage.',
        timeline: [
          { year: '1631', event: 'Construction began' },
          { year: '1648', event: 'Main mausoleum completed' },
          { year: '1653', event: 'Entire complex completed' },
          { year: '1983', event: 'Designated a UNESCO World Heritage Site' }
        ],
        funFacts: [
          'It was built by Shah Jahan in memory of his wife Mumtaz Mahal.',
          'The marble changes color depending on the time of day.',
          'It took around 20,000 artisans to build it.'
        ]
      },
      {
        name: 'Qutub Minar',
        location: 'New Delhi',
        builtYear: '1192',
        dynasty: 'Delhi Sultanate',
        style: 'Indo-Islamic Architecture',
        unesco: true,
        image: '/assets/images/qutub-minar.png',
        description: 'A 73-metre tall tapering tower of five storeys, with a 14.3 metres base diameter, built to celebrate Muslim dominance in Delhi after the defeat of the last Hindu ruler.',
        timeline: [
          { year: '1192', event: 'Foundation laid by Qutb-ud-din Aibak' },
          { year: '1220', event: 'Three storeys added by Iltutmish' },
          { year: '1369', event: 'Top storey damaged by lightning and rebuilt' }
        ],
        funFacts: [
          'It is the tallest brick minaret in the world.',
          'The Iron Pillar in the complex has not rusted in over 1600 years.'
        ]
      }
    ];

    for (const m of monumentsData) {
      const res = await pool.query(`
        INSERT INTO monuments (name, location, built_year, dynasty, style, unesco, image, description)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `, [m.name, m.location, m.builtYear, m.dynasty, m.style, m.unesco, m.image, m.description]);
      
      const monumentId = res.rows[0].id;
      
      for (const t of m.timeline) {
        await pool.query(`
          INSERT INTO monument_timeline (monument_id, year, event)
          VALUES ($1, $2, $3)
        `, [monumentId, t.year, t.event]);
      }
      
      for (const f of m.funFacts) {
        await pool.query(`
          INSERT INTO monument_fun_facts (monument_id, fact)
          VALUES ($1, $2)
        `, [monumentId, f]);
      }
    }
    
    console.log("Seeding completed!");
    process.exit(0);
  } catch (err) {
    console.error("Setup failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

setup();
