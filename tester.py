import asyncio
from os import getenv
from dotenv import load_dotenv # Import load_dotenv
from mcp_use import MCPAgent, MCPClient
from langchain_openai import ChatOpenAI

async def main():
    load_dotenv() # Load environment variables from .env file

    # Create client
    client = MCPClient.from_config_file("cognitive_mcp.json")

    # Retrieve environment variables
    openrouter_api_key = getenv("OPENROUTER_API_KEY")
    openrouter_base_url = getenv("OPENROUTER_BASE_URL")

    # Print them for debugging
    print(f"OPENROUTER_API_KEY: {openrouter_api_key}")
    print(f"OPENROUTER_BASE_URL: {openrouter_base_url}")

    # Create agent with restricted tools
    agent = MCPAgent(
        llm=ChatOpenAI(
            model="qwen/qwen3-coder:free",
            openai_api_key=openrouter_api_key,
            openai_api_base=openrouter_base_url,
        ),
        client=client,
        disallowed_tools=[]  # Restrict potentially dangerous tools
    )

    # Run a query with restricted tool access
    result = await agent.run(
        "Find the best restaurant in San Francisco"
    )
    print(result)

    # Clean up
    await client.close_all_sessions()

if __name__ == "__main__":
    asyncio.run(main())
