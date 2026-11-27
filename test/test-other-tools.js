import 'dotenv/config';
import { serverHandleRequest } from '../dist/index.js';

async function runOtherToolTests() {
  console.log('🧪 Starting other tool tests...');

  const tests = [
    {
      tool: 'search_libraries',
      args: { query: 'react' },
      description: 'Search for libraries'
    },
    {
      tool: 'add_knowledge',
      args: { content: 'React is a JavaScript library for building user interfaces.', type: 'framework', tags: ['frontend', 'javascript'] },
      description: 'Add knowledge to the database'
    },
    {
      tool: 'query_knowledge',
      args: { query: 'What is React?' },
      description: 'Query the knowledge base'
    }
    // We will test fetch_library_documentation after a successful search
  ];

  for (const test of tests) {
    console.log(`\n🚀 Testing ${test.tool}: ${test.description}`);
    try {
      const response = await serverHandleRequest({
        params: { name: test.tool, arguments: test.args }
      });
      console.log(`✅ ${test.tool} call completed.`);
      console.log('📝 Response:');
      console.log(JSON.stringify(response, null, 2));

      if (test.tool === 'search_libraries' && !response.isError) {
        // Now test fetch_library_documentation with a result from the search
        try {
          const searchResult = JSON.parse(response.content[0].text);
          const libraryId = searchResult?.data?.results?.[0]?.id;
          if (libraryId) {
            console.log(`\n🚀 Testing fetch_library_documentation with ID: ${libraryId}`);
            const docResponse = await serverHandleRequest({
              params: { name: 'fetch_library_documentation', arguments: { libraryId: libraryId } }
            });
            console.log(`✅ fetch_library_documentation call completed.`);
            console.log('📝 Response:');
            console.log(JSON.stringify(docResponse, null, 2));
          } else {
             console.log('⚠️ Skipping fetch_library_documentation, no library ID found in search results.');
          }
        } catch (e) {
          console.error('❌ Failed to parse search_libraries response or test fetch_library_documentation:', e);
        }
      }

    } catch (error) {
      console.error(`❌ An error occurred during the ${test.tool} test:`, error);
    }
  }
}

runOtherToolTests();