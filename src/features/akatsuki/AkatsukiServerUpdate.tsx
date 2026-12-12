/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

// Akatsuki: update the server from the WebUI.
//
// The server asks its updater (a root systemd unit added by the install script) to install the newest release, then
// restarts. Docker installs and servers installed before this existed can't, and the server says what to do instead.

import { useState } from 'react';
import { gql } from '@apollo/client/core';
import { useQuery } from '@apollo/client/react';
import Button from '@mui/material/Button';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { makeToast } from '@/base/utils/Toast.ts';

type ServerUpdateState = { canUpdate: boolean; reason: string | null; requested: boolean };

const SERVER_UPDATE = gql`
    query AkatsukiServerUpdate {
        akatsukiServerUpdate {
            canUpdate
            reason
            requested
        }
    }
`;

const UPDATE_SERVER = gql`
    mutation AkatsukiUpdateServer {
        akatsukiUpdateServer {
            canUpdate
            reason
            requested
        }
    }
`;

export const useAkatsukiServerUpdate = () => {
    const { t } = useLingui();
    const [updating, setUpdating] = useState(false);

    const { data } = useQuery<{ akatsukiServerUpdate: ServerUpdateState }>(SERVER_UPDATE, {
        client: requestManager.graphQLClient.client,
        fetchPolicy: 'network-only',
        // an older server without this API answers with an error: fall back to the download link
        errorPolicy: 'ignore',
    });
    const state = data?.akatsukiServerUpdate;

    const update = async () => {
        setUpdating(true);
        try {
            const result = await requestManager.graphQLClient.client.mutate<{
                akatsukiUpdateServer: ServerUpdateState;
            }>({ mutation: UPDATE_SERVER });
            const after = result.data?.akatsukiUpdateServer;
            if (after?.requested) {
                makeToast(t`Updating the server. It restarts in a minute or two; reload this page then.`, 'info');
            } else {
                makeToast(after?.reason ?? t`Could not start the update`, 'warning');
                setUpdating(false);
            }
        } catch (e) {
            makeToast(t`Could not start the update`, 'error', e instanceof Error ? e.message : undefined);
            setUpdating(false);
        }
    };

    return {
        canUpdate: !!state?.canUpdate,
        reason: state?.reason ?? null,
        updating: updating || !!state?.requested,
        update,
    };
};

/** A row for the About page: an update button, or what to do when this server can't update from here. */
export const AkatsukiServerUpdateItem = ({ tag }: { tag: string }) => {
    const { t } = useLingui();
    const { canUpdate, reason, updating, update } = useAkatsukiServerUpdate();

    if (!canUpdate && !reason) {
        return null;
    }

    return (
        <ListItem
            secondaryAction={
                canUpdate ? (
                    <Button variant="contained" size="small" disabled={updating} onClick={update}>
                        {updating ? t`Updating…` : t`Update now`}
                    </Button>
                ) : undefined
            }
        >
            <ListItemText primary={t`Update to ${tag}`} secondary={canUpdate ? undefined : reason} />
        </ListItem>
    );
};
