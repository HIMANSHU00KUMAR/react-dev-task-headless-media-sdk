import { MediaSDK } from './client';

async function runTests() {
  console.log('--- Running MediaSDK Core Logic Tests ---');
  const sdk = new MediaSDK({ apiKey: 'test-key-123', cacheTtlMs: 5000 });

  // 1. Test Key Assignment
  if (!sdk.hasApiKey()) {
    throw new Error('SDK should report it has an API key');
  }
  console.log('✅ API key assignment verified.');

  // 2. Test Event Emitter
  let viewEventCount = 0;
  let viewPayload: any = null;

  sdk.events.subscribe('view', (payload) => {
    viewEventCount++;
    viewPayload = payload;
  });

  const mockPhoto = {
    id: 987,
    width: 1920,
    height: 1080,
    url: 'https://example.com/photo/987',
    photographer: 'Tester',
    photographer_url: 'https://example.com/tester',
    photographer_id: 11,
    avg_color: '#ffffff',
    src: {
      original: 'https://example.com/original.jpg',
      large2x: 'https://example.com/large2x.jpg',
      large: 'https://example.com/large.jpg',
      medium: 'https://example.com/medium.jpg',
      small: 'https://example.com/small.jpg',
      portrait: 'https://example.com/portrait.jpg',
      landscape: 'https://example.com/landscape.jpg',
      tiny: 'https://example.com/tiny.jpg'
    },
    liked: false,
    alt: 'Test Photo Alt'
  };

  sdk.trackView('photo', 987, mockPhoto);

  if (viewEventCount !== 1) {
    throw new Error('Event emitter subscribe/emit failed');
  }

  if (viewPayload.id !== 987 || viewPayload.type !== 'photo' || viewPayload.item.photographer !== 'Tester') {
    throw new Error('Event payload mismatch');
  }
  console.log('✅ Event Emitter view tracking verified.');

  // 3. Test Download Event
  let downloadEventCount = 0;
  let downloadPayload: any = null;

  sdk.events.subscribe('download', (payload) => {
    downloadEventCount++;
    downloadPayload = payload;
  });

  sdk.trackDownload('video', 555, 'https://example.com/video.mp4');

  if (downloadEventCount !== 1) {
    throw new Error('Event emitter subscribe/emit failed for download');
  }

  if (downloadPayload.id !== 555 || downloadPayload.type !== 'video' || downloadPayload.url !== 'https://example.com/video.mp4') {
    throw new Error('Download event payload mismatch');
  }
  console.log('✅ Event Emitter download tracking verified.');

  console.log('🎉 All media-core unit logic tests passed successfully!');
}

runTests().catch((err) => {
  console.error('❌ Test execution failed:', err);
  process.exit(1);
});
