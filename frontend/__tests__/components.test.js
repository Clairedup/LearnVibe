import React from 'react';
import VideoPlayer from '../components/VideoPlayer';
import Checkout from '../components/Checkout';

test('VideoPlayer imports', () => { const el = <VideoPlayer src="/test.mp4"/>; expect(el).toBeDefined(); });
test('Checkout imports', () => { const el = <Checkout amountCents={1000}/>; expect(el).toBeDefined(); });
