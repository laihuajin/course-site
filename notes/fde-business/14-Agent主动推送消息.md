# Agent 主动推送消息

![Events 交给 Agents 处理，产出结果直接发送给飞书用户](assets/agent-proactive-message-flow.png)

```python
from deal_pilot.utils.run_agent import send_agent_message

OPEN_ID = "ou_2d779ecc06dfba77633de1cb81ca4bcd"
message = "这是一条主动推送测试消息。提醒时间已到，请提醒当前用户：查看待处理事项。"

await send_agent_message(
    agent_name="main_agent",
    message=message,
    user_id=OPEN_ID,
)

```
