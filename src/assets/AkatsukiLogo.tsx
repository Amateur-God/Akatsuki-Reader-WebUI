/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { SvgIconProps } from '@mui/material/SvgIcon';
import SvgIcon from '@mui/material/SvgIcon';

// Akatsuki: the crimson ring and blades mark from .github/branding/logo.svg.
export const AkatsukiLogo = ({ glyphColor = '#FF1018', ...props }: SvgIconProps & { glyphColor?: string }) => (
    <SvgIcon {...props} viewBox="28 68 383 383">
        <path
            d="M 142 292 A 120 120 0 1 1 155 322"
            fill="none"
            stroke={glyphColor}
            strokeWidth={26}
            strokeLinecap="round"
        />
        <polygon points="48,292 156,282 268,292 156,302" fill={glyphColor} />
        <polygon points="104,316 156,311 208,316 156,321" fill={glyphColor} />
    </SvgIcon>
);
