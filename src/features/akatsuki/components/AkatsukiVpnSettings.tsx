/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

// Akatsuki: the server's built-in WireGuard VPN (wireproxy). The server switches VPN server by itself when sites block
// or rate-limit it; this shows what it is doing and manages the configs. Configs hold a private key: they are only
// ever sent to the server, which never sends them back.

import { useRef, useState } from 'react';
import { gql } from '@apollo/client/core';
import { useQuery } from '@apollo/client/react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import DeleteIcon from '@mui/icons-material/Delete';
import { useLingui } from '@lingui/react/macro';
import { requestManager } from '@/lib/requests/RequestManager.ts';
import { makeToast } from '@/base/utils/Toast.ts';
import { getErrorMessage } from '@/lib/HelperFunctions.ts';
import { Confirmation } from '@/base/AppAwaitableComponent.ts';
import { ListSubheader } from '@/base/components/lists/ListSubheader.tsx';
import { GET_SERVER_SETTINGS } from '@/lib/graphql/settings/SettingsQuery.ts';

type VpnServer = { name: string; endpoint: string; failing: boolean; refusedBy: string[] };

type VpnStatus = {
    enabled: boolean;
    status: string;
    current: string | null;
    exitIp: string | null;
    restartNeeded: boolean;
    servers: VpnServer[];
    lastSwitch: { at: number; from: string | null; to: string; reason: string } | null;
    supported: boolean;
};

type VpnSettings = { vpnEnabled: boolean; vpnAutoSwitch: boolean; vpnFailClosed: boolean; vpnPort: number };

const STATUS_FIELDS = `
    enabled
    status
    current
    exitIp
    restartNeeded
    servers {
        name
        endpoint
        failing
        refusedBy
    }
    lastSwitch {
        at
        from
        to
        reason
    }
    supported
`;

const VPN = gql`
    query AkatsukiVpn {
        akatsukiVpn {
            ${STATUS_FIELDS}
        }
        akatsukiSettings {
            vpnEnabled
            vpnAutoSwitch
            vpnFailClosed
            vpnPort
        }
    }
`;

const UPDATE_SETTINGS = gql`
    mutation AkatsukiVpnSettings($patch: AkatsukiSettingsPatchInput!) {
        akatsukiUpdateSettings(patch: $patch) {
            vpnEnabled
            vpnAutoSwitch
            vpnFailClosed
            vpnPort
        }
    }
`;

const ADD_SERVER = gql`
    mutation AkatsukiVpnAddServer($name: String!, $config: String!) {
        akatsukiVpnAddServer(name: $name, config: $config) {
            ${STATUS_FIELDS}
        }
    }
`;

const REMOVE_SERVER = gql`
    mutation AkatsukiVpnRemoveServer($name: String!) {
        akatsukiVpnRemoveServer(name: $name) {
            ${STATUS_FIELDS}
        }
    }
`;

const SWITCH = gql`
    mutation AkatsukiVpnSwitch($name: String) {
        akatsukiVpnSwitch(name: $name) {
            ${STATUS_FIELDS}
        }
    }
`;

/** A server name the server accepts, from a file name such as "gb-lon-wg-001.conf". */
export const vpnServerName = (fileName: string): string =>
    fileName
        .replace(/\.conf$/i, '')
        .replaceAll(/[^A-Za-z0-9 ._-]/g, '-')
        .replace(/^[^A-Za-z0-9]+/, '')
        .slice(0, 64);

export const AkatsukiVpnSettings = () => {
    const { t } = useLingui();
    const { client } = requestManager.graphQLClient;
    const fileInput = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [pasteOpen, setPasteOpen] = useState(false);
    const [pasteName, setPasteName] = useState('');
    const [pasteConfig, setPasteConfig] = useState('');

    const { data, refetch } = useQuery<{ akatsukiVpn: VpnStatus; akatsukiSettings: VpnSettings }>(VPN, {
        client,
        fetchPolicy: 'network-only',
        pollInterval: 10_000,
        // a server without the VPN answers with an error: show nothing
        errorPolicy: 'ignore',
    });
    const vpn = data?.akatsukiVpn;
    const settings = data?.akatsukiSettings;
    if (!vpn || !settings) {
        return null;
    }

    // the server rewrites its SOCKS proxy setting when the VPN goes on or off
    const refreshProxySettings = () => client.refetchQueries({ include: [GET_SERVER_SETTINGS] }).catch(() => {});

    const run = async (action: () => Promise<unknown>, failure: string) => {
        setBusy(true);
        try {
            await action();
        } catch (e) {
            makeToast(failure, 'error', getErrorMessage(e));
        } finally {
            await refetch().catch(() => {});
            setBusy(false);
        }
    };

    const update = (patch: Partial<VpnSettings>) =>
        run(
            async () => {
                await client.mutate({ mutation: UPDATE_SETTINGS, variables: { patch } });
                if (patch.vpnEnabled !== undefined) {
                    // give the server a moment to take over (or give back) the proxy setting
                    setTimeout(refreshProxySettings, 3_000);
                }
            },
            t`Could not change the VPN settings`,
        );

    const addConfigs = async (files: FileList | null) => {
        if (!files?.length) {
            return;
        }
        setBusy(true);
        let added = 0;
        for (const file of Array.from(files)) {
            const name = vpnServerName(file.name);
            try {
                // eslint-disable-next-line no-await-in-loop
                await client.mutate({ mutation: ADD_SERVER, variables: { name, config: await file.text() } });
                added += 1;
            } catch (e) {
                makeToast(t`Could not add ${file.name}`, 'error', getErrorMessage(e));
            }
        }
        if (added) {
            makeToast(t`Added ${added} VPN server(s)`, 'success');
        }
        if (fileInput.current) {
            fileInput.current.value = '';
        }
        await refetch().catch(() => {});
        setBusy(false);
    };

    const addPasted = () =>
        run(
            async () => {
                await client.mutate({
                    mutation: ADD_SERVER,
                    variables: { name: vpnServerName(pasteName.trim()), config: pasteConfig },
                });
                setPasteOpen(false);
                setPasteName('');
                setPasteConfig('');
            },
            t`Could not add the VPN server`,
        );

    const remove = async (name: string) => {
        try {
            await Confirmation.show({
                title: t`Remove ${name}?`,
                message: t`The server deletes its copy of this WireGuard config.`,
            });
        } catch {
            return;
        }
        await run(() => client.mutate({ mutation: REMOVE_SERVER, variables: { name } }), t`Could not remove ${name}`);
    };

    const switchTo = (name: string | null) =>
        run(() => client.mutate({ mutation: SWITCH, variables: { name } }), t`Could not switch VPN server`);

    const statusLine = [vpn.status, vpn.current && t`through ${vpn.current}`, vpn.exitIp && t`exit IP ${vpn.exitIp}`]
        .filter(Boolean)
        .join(' · ');

    return (
        <List
            subheader={
                <ListSubheader component="div" id="server-settings-akatsuki-vpn">
                    {t`VPN (WireGuard)`}
                </ListSubheader>
            }
        >
            {!vpn.supported && (
                <ListItem>
                    <ListItemText
                        secondary={t`wireproxy has no build for this server's system, so the VPN can't run here.`}
                    />
                </ListItem>
            )}
            <ListItem>
                <ListItemText
                    primary={t`Use the VPN`}
                    secondary={
                        settings.vpnEnabled
                            ? statusLine
                            : t`Sends the server's traffic through one of your WireGuard configs, and switches to another when sites block or rate-limit it. Takes over the SOCKS proxy setting while on.`
                    }
                />
                <Switch
                    edge="end"
                    disabled={busy || !vpn.supported}
                    checked={settings.vpnEnabled}
                    onChange={(e) => update({ vpnEnabled: e.target.checked })}
                />
            </ListItem>
            {vpn.restartNeeded && (
                <ListItem>
                    <ListItemText
                        primary={t`Restart the server`}
                        secondary={t`The server's browser (used for Cloudflare checks) started before the VPN changed; it follows after a restart.`}
                        slotProps={{ primary: { color: 'warning.main' } }}
                    />
                </ListItem>
            )}
            {vpn.lastSwitch && (
                <ListItem>
                    <ListItemText
                        primary={t`Last switch: ${vpn.lastSwitch.from ?? '-'} → ${vpn.lastSwitch.to}`}
                        secondary={`${new Date(vpn.lastSwitch.at * 1000).toLocaleString()} · ${vpn.lastSwitch.reason}`}
                    />
                </ListItem>
            )}
            <ListItem>
                <ListItemText
                    primary={t`Switch automatically`}
                    secondary={t`On a Cloudflare block, repeated "429 Too Many Requests", or when the VPN server stops answering. At most every 5 minutes and 6 times an hour.`}
                />
                <Switch
                    edge="end"
                    disabled={busy}
                    checked={settings.vpnAutoSwitch}
                    onChange={(e) => update({ vpnAutoSwitch: e.target.checked })}
                />
            </ListItem>
            <ListItem>
                <ListItemText
                    primary={t`Block traffic when the VPN is down`}
                    secondary={t`Otherwise the server goes out without the VPN (your previous proxy setting) until a VPN server answers again.`}
                />
                <Switch
                    edge="end"
                    disabled={busy}
                    checked={settings.vpnFailClosed}
                    onChange={(e) => update({ vpnFailClosed: e.target.checked })}
                />
            </ListItem>
            {vpn.servers.map((server) => {
                const details = [
                    server.endpoint,
                    server.failing && t`not answering`,
                    server.refusedBy.length > 0 && t`refused by ${server.refusedBy.join(', ')}`,
                ]
                    .filter(Boolean)
                    .join(' · ');
                const isCurrent = server.name === vpn.current;
                return (
                    <ListItem
                        key={server.name}
                        secondaryAction={
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <Button
                                    size="small"
                                    disabled={busy || isCurrent || !settings.vpnEnabled}
                                    onClick={() => switchTo(server.name)}
                                >
                                    {isCurrent ? t`In use` : t`Use`}
                                </Button>
                                <Tooltip title={t`Remove`}>
                                    <span>
                                        <IconButton edge="end" disabled={busy} onClick={() => remove(server.name)}>
                                            <DeleteIcon />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            </Stack>
                        }
                    >
                        <ListItemText
                            sx={{ pr: 14 }}
                            primary={server.name}
                            secondary={details}
                            slotProps={{ primary: { sx: { fontWeight: isCurrent ? 'bold' : undefined } } }}
                        />
                    </ListItem>
                );
            })}
            <ListItem>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                    <Button variant="outlined" disabled={busy} onClick={() => fileInput.current?.click()}>
                        {t`Upload configs`}
                    </Button>
                    <Button variant="outlined" disabled={busy} onClick={() => setPasteOpen(true)}>
                        {t`Paste a config`}
                    </Button>
                    <Button
                        variant="outlined"
                        disabled={busy || !settings.vpnEnabled || vpn.servers.length < 2}
                        onClick={() => switchTo(null)}
                    >
                        {t`Switch now`}
                    </Button>
                </Stack>
                <input
                    ref={fileInput}
                    type="file"
                    accept=".conf,text/plain"
                    multiple
                    hidden
                    onChange={(e) => addConfigs(e.target.files)}
                />
            </ListItem>
            <Dialog open={pasteOpen} onClose={() => setPasteOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>{t`Add a WireGuard config`}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label={t`Name`}
                            value={pasteName}
                            onChange={(e) => setPasteName(e.target.value)}
                            placeholder="gb-lon-wg-001"
                        />
                        <TextField
                            label={t`Config`}
                            value={pasteConfig}
                            onChange={(e) => setPasteConfig(e.target.value)}
                            placeholder={
                                '[Interface]\nPrivateKey = …\nAddress = …\n\n[Peer]\nPublicKey = …\nEndpoint = …'
                            }
                            multiline
                            minRows={8}
                            slotProps={{ htmlInput: { spellCheck: false, autoComplete: 'off' } }}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPasteOpen(false)}>{t`Cancel`}</Button>
                    <Button
                        disabled={busy || !vpnServerName(pasteName.trim()) || !pasteConfig.trim()}
                        onClick={addPasted}
                    >
                        {t`Add`}
                    </Button>
                </DialogActions>
            </Dialog>
        </List>
    );
};
