DO $$
DECLARE
    i INTEGER;
    j INTEGER;
    reading_id INTEGER;
    listening_id INTEGER;
BEGIN
    FOR i IN 1..10 LOOP
        INSERT INTO ielts_tasks(type, title, content, audio_url, metadata_json)
        VALUES (
            'READING',
            'Reading Test ' || i,
            'This is reading passage #' || i || ' covering arguments, data and opinions for IELTS simulation.',
            NULL,
            '{"time_limit_minutes":60,"module":"practice"}'
        ) RETURNING id INTO reading_id;

        FOR j IN 1..10 LOOP
            INSERT INTO task_questions(task_id, question_text, question_type, correct_answer, question_order)
            VALUES (
                reading_id,
                CASE WHEN j % 2 = 0
                    THEN '[FILL] Reading ' || i || ' question ' || j || ': complete the sentence with one word.'
                    ELSE '[MCQ] Reading ' || i || ' question ' || j || ': A) option1 B) option2 C) option3 D) option4'
                END,
                CASE WHEN j % 2 = 0 THEN 'FILL_IN_BLANK' ELSE 'MULTIPLE_CHOICE' END,
                CASE WHEN j % 2 = 0 THEN 'keyword' ELSE 'B' END,
                j
            );
        END LOOP;
    END LOOP;

    FOR i IN 1..10 LOOP
        INSERT INTO ielts_tasks(type, title, content, audio_url, metadata_json)
        VALUES (
            'LISTENING',
            'Listening Test ' || i,
            'Listen to recording #' || i || ' and complete the answers.',
            'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-' || i || '.mp3',
            '{"time_limit_minutes":40,"module":"practice"}'
        ) RETURNING id INTO listening_id;

        FOR j IN 1..10 LOOP
            INSERT INTO task_questions(task_id, question_text, question_type, correct_answer, question_order)
            VALUES (
                listening_id,
                CASE WHEN j % 2 = 0
                    THEN '[FILL] Listening ' || i || ' question ' || j || ': write one word.'
                    ELSE '[MCQ] Listening ' || i || ' question ' || j || ': A) option1 B) option2 C) option3 D) option4'
                END,
                CASE WHEN j % 2 = 0 THEN 'FILL_IN_BLANK' ELSE 'MULTIPLE_CHOICE' END,
                CASE WHEN j % 2 = 0 THEN 'keyword' ELSE 'B' END,
                j
            );
        END LOOP;
    END LOOP;
END $$;

INSERT INTO ielts_tasks(type, title, content, metadata_json)
SELECT 'WRITING', 'Writing Task 2 Topic ' || gs, 'Discuss both views and give your opinion. Topic #' || gs || '.', '{"time_limit_minutes":40}'
FROM generate_series(1, 11) gs;

INSERT INTO ielts_tasks(type, title, content, metadata_json)
SELECT 'SPEAKING', 'Speaking Card Set ' || gs, 'Part 1: personal questions; Part 2: long turn; Part 3: discussion. Set #' || gs, '{"parts":["part1","part2","part3"]}'
FROM generate_series(1, 11) gs;
