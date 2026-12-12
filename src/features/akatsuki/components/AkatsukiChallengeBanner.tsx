/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

// Akatsuki: checks the server could not pass on its own, shown until they are solved.
//
// The server pauses a source's downloads when a site wants a Cloudflare check that FlareSolverr can't pass. Solving
// it happens in the server's own browser (its web view page), so the clearance belongs to the server.

import { useState } from 'react';
import { gql } from '@apollo/client/core';
import { useQuery } from '@apollo/client/react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { makeToast } from '@/base/utils/Toast.ts';

type PendingChallenge = { host: string; url: string };

const PENDING_CHALLENGES = gql`
    query AkatsukiPendingChallenges {
        akatsukiPendingChallenges {
            host
            url
        }
    }
`;

const CHALLENGE_SOLVED = gql`
    query AkatsukiCloudflareSolved($url: String!) {
        akatsukiCloudflareSolved(url: $url)
    }
`;

const DISMISS_CHALLENGE = gql`
    mutation AkatsukiDismissChallenge($host: String!) {
        akatsukiDismissChallenge(host: $host)
    }
`;

const POLL_INTERVAL_MS = 60_000;

export const AkatsukiChallengeBanner = () => {
    const { t } = useLingui();
    const [checking, setChecking] = useState<string | null>(null);

    const { data, refetch } = useQuery<{ akatsukiPendingChallenges: PendingChallenge[] }>(PENDING_CHALLENGES, {
        client: requestManager.graphQLClient.client,
        pollInterval: POLL_INTERVAL_MS,
        fetchPolicy: 'network-only',
        // an older server without the Akatsuki API answers with an error: show nothing
        errorPolicy: 'ignore',
    });

    const pending = data?.akatsukiPendingChallenges ?? [];
    if (!pending.length) {
        return null;
    }

    const checkSolved = async (challenge: PendingChallenge) => {
        setChecking(challenge.host);
        try {
            const result = await requestManager.graphQLClient.client.query<{ akatsukiCloudflareSolved: boolean }>({
                query: CHALLENGE_SOLVED,
                variables: { url: challenge.url },
                fetchPolicy: 'network-only',
            });
            if (result.data?.akatsukiCloudflareSolved) {
                makeToast(t`Check passed, the paused downloads are queued again`, 'success');
                await refetch();
            } else {
                makeToast(t`The server has no clearance yet; finish the check in the opened page first`, 'warning');
            }
        } catch (e) {
            makeToast(t`Could not ask the server`, 'error', e instanceof Error ? e.message : undefined);
        } finally {
            setChecking(null);
        }
    };

    const dismiss = async (challenge: PendingChallenge) => {
        try {
            await requestManager.graphQLClient.client.mutate({
                mutation: DISMISS_CHALLENGE,
                variables: { host: challenge.host },
            });
            await refetch();
        } catch (e) {
            makeToast(t`Could not ask the server`, 'error', e instanceof Error ? e.message : undefined);
        }
    };

    return (
        <Stack
            sx={{
                position: 'fixed',
                bottom: 16,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: (theme) => theme.zIndex.snackbar,
                width: 'min(640px, calc(100% - 32px))',
                gap: 1,
            }}
        >
            {pending.map((challenge) => (
                <Alert
                    key={challenge.host}
                    severity="warning"
                    variant="filled"
                    action={
                        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                            <Button
                                color="inherit"
                                size="small"
                                href={requestManager.getWebviewUrl(challenge.url)}
                                target="_blank"
                                rel="noreferrer"
                            >
                                {t`Solve`}
                            </Button>
                            <Button
                                color="inherit"
                                size="small"
                                disabled={checking === challenge.host}
                                onClick={() => checkSolved(challenge)}
                            >
                                {t`Done`}
                            </Button>
                            <Button color="inherit" size="small" onClick={() => dismiss(challenge)}>
                                {t`Dismiss`}
                            </Button>
                        </Stack>
                    }
                >
                    {t`Cloudflare check needed for ${challenge.host}. Downloads from it are paused.`}
                </Alert>
            ))}
        </Stack>
    );
};
