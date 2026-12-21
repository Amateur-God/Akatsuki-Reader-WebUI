/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import { gql } from '@apollo/client/core';
import { requestManager } from '@/lib/requests/RequestManager.ts';

const RECORD_MIGRATION = gql`
    mutation AkatsukiRecordMigration($from: [Int!]!, $to: Int!) {
        akatsukiRecordMigration(fromMangaIds: $from, toMangaId: $to) {
            seq
        }
    }
`;

/**
 * Akatsuki: tells the server a migration is starting, so the Akatsuki Reader apps move their own entry across right
 * away (reading history, categories and all) instead of seeing two entries until the migration is done.
 * A server without this does nothing; the migration goes ahead either way.
 */
export const recordAkatsukiMigration = async (fromMangaId: number, toMangaId: number): Promise<void> => {
    try {
        await requestManager.graphQLClient.client.mutate({
            mutation: RECORD_MIGRATION,
            variables: { from: [fromMangaId], to: toMangaId },
        });
    } catch {
        // an older server: the apps still catch up from the library sync
    }
};
