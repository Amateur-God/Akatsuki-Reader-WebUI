/*
 * Copyright (C) Contributors to the Suwayomi project
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import type { SvgIconProps } from '@mui/material/SvgIcon';
import SvgIcon from '@mui/material/SvgIcon';

// Akatsuki: the Sunrise Spine mark (a dawn arch over an open book) from .github/branding/logo.svg.
export const AkatsukiLogo = ({ glyphColor = '#FF1018', ...props }: SvgIconProps & { glyphColor?: string }) => (
    <SvgIcon {...props} viewBox="106 124 812 812">
        <path
            d="M 126 435 L 255 425 L 317 419 A 195 195 0 0 1 707 419 L 769 425 L 898 435 L 672 437 A 160 160 0 0 0 352 437 Z"
            fill={glyphColor}
        />
        <g fill="none" stroke={glyphColor} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round">
            <line x1="512" y1="542" x2="512" y2="745" />
            <path d="M 512 545 Q 425 488 288 484 L 255 678 Q 420 672 512 742" />
            <path d="M 512 545 Q 599 488 736 484 L 769 678 Q 604 672 512 742" />
            <path d="M 245 514 L 205 704 Q 405 698 478 766 Q 512 796 546 766 Q 619 698 819 704 L 779 514" />
        </g>
    </SvgIcon>
);
