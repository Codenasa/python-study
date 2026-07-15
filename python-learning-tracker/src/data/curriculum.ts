import type {
  CurriculumTask,
  CurriculumWeek,
  LearningProject,
} from '../domain/types'

type TaskBlueprint = {
  title: string
  detail: string
}

type WeekBlueprint = Omit<CurriculumWeek, 'tasks'> & {
  tasks: TaskBlueprint[]
}

const weekBlueprints: WeekBlueprint[] = [
  {
    number: 1,
    phase: '基础语法',
    title: '开启 Python 旅程',
    goal: '配置 Python 环境，并掌握变量、计算、字符串和终端交互。',
    outcome: '个人信息卡片',
    tasks: [
      {
        title: '安装并运行 Python',
        detail: '安装 Python 3，并在终端运行一行 print 代码。',
      },
      {
        title: '认识变量与赋值',
        detail: '创建姓名、年龄和城市变量，再打印它们的值。',
      },
      {
        title: '数字和计算',
        detail: '用四则运算计算一周学习时长和平均每日时长。',
      },
      {
        title: '字符串与格式化',
        detail: '使用 f-string 组合一段包含个人信息的介绍。',
      },
      {
        title: '输入与输出',
        detail: '用 input 获取两项信息，并把结果清晰地打印出来。',
      },
      {
        title: '完成个人信息卡片',
        detail: '整合本周代码，生成可重复运行的个人信息卡片。',
      },
    ],
  },
  {
    number: 2,
    phase: '基础语法',
    title: '条件与循环',
    goal: '使用判断和循环控制程序流程。',
    outcome: '猜数字游戏',
    tasks: [
      {
        title: '布尔值与比较',
        detail: '练习六种比较运算，并打印每个表达式的布尔结果。',
      },
      {
        title: '编写条件判断',
        detail: '根据输入的分数，用 if、elif、else 输出等级。',
      },
      {
        title: '组合多个条件',
        detail: '使用 and、or、not 判断用户是否满足报名条件。',
      },
      {
        title: '使用 for 循环',
        detail: '用 for 和 range 依次打印 1 到 10 的平方。',
      },
      {
        title: '使用 while 循环',
        detail: '用 while 重复读取输入，直到用户输入退出指令。',
      },
      {
        title: '完成猜数字游戏',
        detail: '实现带大小提示和次数统计的命令行猜数字游戏。',
      },
    ],
  },
  {
    number: 3,
    phase: '基础语法',
    title: '数据容器',
    goal: '使用常见容器组织、遍历和统计数据。',
    outcome: '成绩统计程序',
    tasks: [
      {
        title: '创建和修改列表',
        detail: '创建课程列表，并练习添加、删除、修改和排序。',
      },
      {
        title: '遍历列表',
        detail: '遍历一组成绩，输出每项成绩和是否及格。',
      },
      {
        title: '使用字典',
        detail: '用字典保存学生姓名与成绩，并查询指定学生。',
      },
      {
        title: '认识元组与集合',
        detail: '用元组保存固定坐标，用集合去除重复课程名。',
      },
      {
        title: '处理字符串',
        detail: '清理一段输入文本，并统计单词数量和出现次数。',
      },
      {
        title: '完成成绩统计程序',
        detail: '计算成绩的最高分、最低分、平均分和及格人数。',
      },
    ],
  },
  {
    number: 4,
    phase: '基础语法',
    title: '函数与拆分',
    goal: '把重复逻辑拆成职责清晰、可复用的函数。',
    outcome: '命令行计算器',
    tasks: [
      {
        title: '定义第一个函数',
        detail: '定义并调用一个输出欢迎语的无参数函数。',
      },
      {
        title: '参数与返回值',
        detail: '编写接收两个数字并返回计算结果的函数。',
      },
      {
        title: '默认参数',
        detail: '为格式化问候语的函数添加可覆盖的默认称呼。',
      },
      {
        title: '变量作用域',
        detail: '分别使用局部变量和全局变量，观察它们的可见范围。',
      },
      {
        title: '拆分重复代码',
        detail: '把一段重复输入与校验逻辑提取成独立函数。',
      },
      {
        title: '完成命令行计算器',
        detail: '用多个函数完成支持四则运算和连续使用的计算器。',
      },
    ],
  },
  {
    number: 5,
    phase: '完整程序',
    title: '文件与异常',
    goal: '安全地读写文件，并为失败场景提供清晰反馈。',
    outcome: '文本日记',
    tasks: [
      {
        title: '读取文本文件',
        detail: '读取一个 UTF-8 文本文件，并逐行输出其内容。',
      },
      {
        title: '写入文本文件',
        detail: '把用户输入追加到文件，并确认原有内容未被覆盖。',
      },
      {
        title: '使用 pathlib',
        detail: '用 Path 创建目录、拼接路径并检查文件是否存在。',
      },
      {
        title: '捕获常见异常',
        detail: '捕获文件不存在和输入格式错误，并避免程序崩溃。',
      },
      {
        title: '设计错误提示',
        detail: '把技术异常转换成用户能理解且可继续操作的提示。',
      },
      {
        title: '完成文本日记',
        detail: '实现可按日期追加和查看内容的命令行文本日记。',
      },
    ],
  },
  {
    number: 6,
    phase: '完整程序',
    title: '面向对象',
    goal: '使用类、对象和协作关系描述程序中的实体。',
    outcome: '图书管理模型',
    tasks: [
      {
        title: '创建类和对象',
        detail: '定义 Book 类，并创建两个具有不同数据的对象。',
      },
      {
        title: '属性与方法',
        detail: '为 Book 添加借出状态和展示信息的方法。',
      },
      {
        title: '初始化对象',
        detail: '使用 __init__ 接收并保存书名、作者和编号。',
      },
      {
        title: '类之间的协作',
        detail: '让 Library 对象管理多本 Book 的添加与查找。',
      },
      {
        title: '重构过程式代码',
        detail: '把字典列表形式的图书逻辑重构为类和对象。',
      },
      {
        title: '完成图书管理模型',
        detail: '实现图书添加、借出、归还和列表展示。',
      },
    ],
  },
  {
    number: 7,
    phase: '完整程序',
    title: '模块与工具',
    goal: '组织模块、管理依赖，并自动处理一批文件。',
    outcome: '文件整理工具',
    tasks: [
      {
        title: '导入标准库',
        detail: '使用 datetime、random 或 statistics 完成一个小练习。',
      },
      {
        title: '拆分自定义模块',
        detail: '把工具函数移到独立模块，并从主程序导入调用。',
      },
      {
        title: '使用 pip',
        detail: '安装一个第三方包，查看版本后在脚本中成功导入。',
      },
      {
        title: '创建虚拟环境',
        detail: '创建并激活虚拟环境，再生成依赖清单文件。',
      },
      {
        title: '批量处理文件',
        detail: '遍历测试目录中的文件，并按扩展名统计数量。',
      },
      {
        title: '完成文件整理工具',
        detail: '按文件类型把测试文件移动到对应子目录。',
      },
    ],
  },
  {
    number: 8,
    phase: '完整程序',
    title: 'SQLite 数据库',
    goal: '使用 SQLite 持久化并维护结构化数据。',
    outcome: '通讯录程序',
    tasks: [
      {
        title: '认识关系型数据库',
        detail: '画出联系人表字段，并标明主键和必填字段。',
      },
      {
        title: '创建 SQLite 表',
        detail: '用 sqlite3 创建联系人表，并检查表结构。',
      },
      {
        title: '插入和查询数据',
        detail: '使用参数化 SQL 插入联系人并查询完整列表。',
      },
      {
        title: '更新和删除数据',
        detail: '按联系人编号更新电话，并删除一条测试数据。',
      },
      {
        title: '封装数据库操作',
        detail: '把连接、查询和写入操作拆成独立函数。',
      },
      {
        title: '完成通讯录程序',
        detail: '实现联系人新增、查询、修改和删除的命令行流程。',
      },
    ],
  },
  {
    number: 9,
    phase: '方向实践',
    title: '自动化入门',
    goal: '组合 CSV、文件系统和网络请求完成批处理任务。',
    outcome: 'CSV 批处理脚本',
    tasks: [
      {
        title: '读取 CSV 数据',
        detail: '读取示例 CSV，并打印表头和每一行数据。',
      },
      {
        title: '清洗表格字段',
        detail: '去除字段首尾空格，并统一缺失值和日期格式。',
      },
      {
        title: '批量重命名文件',
        detail: '为测试文件按统一前缀和序号生成新名称。',
      },
      {
        title: '调用 HTTP API',
        detail: '请求一个公开 API，并检查状态码和响应内容。',
      },
      {
        title: '保存处理结果',
        detail: '把清洗后的记录写入新的 CSV 文件。',
      },
      {
        title: '完成 CSV 批处理脚本',
        detail: '实现读取、清洗、统计并导出 CSV 的完整流程。',
      },
    ],
  },
  {
    number: 10,
    phase: '方向实践',
    title: 'Web 与数据体验',
    goal: '体验 API、Web 路由、表格分析和图表展示。',
    outcome: 'API 数据展示',
    tasks: [
      {
        title: '理解请求与响应',
        detail: '记录一次 GET 请求的地址、状态码、响应头和响应体。',
      },
      {
        title: '解析 JSON 数据',
        detail: '从嵌套 JSON 中提取三项字段并格式化输出。',
      },
      {
        title: '体验 Flask 路由',
        detail: '创建一个 Flask 路由，并在浏览器看到中文响应。',
      },
      {
        title: '体验 Pandas 表格',
        detail: '用 Pandas 读取 CSV，并查看前五行和描述统计。',
      },
      {
        title: '生成简单图表',
        detail: '选择一列数据生成柱状图，并补充标题和坐标标签。',
      },
      {
        title: '完成 API 数据展示',
        detail: '获取 API 数据，并在页面或图表中展示关键字段。',
      },
    ],
  },
  {
    number: 11,
    phase: '方向实践',
    title: '毕业项目冲刺',
    goal: '确定方向并完成一个范围明确、可以运行的项目。',
    outcome: '可运行项目',
    tasks: [
      {
        title: '选择毕业项目方向',
        detail: '从自动化、Web、数据分析中选择一个项目方向。',
      },
      {
        title: '写出功能清单',
        detail: '列出三个必须完成的核心功能和暂不实现的功能。',
      },
      {
        title: '搭建项目骨架',
        detail: '创建入口、模块和数据目录，并运行最小版本。',
      },
      {
        title: '完成核心功能',
        detail: '实现功能清单中最重要的完整使用流程。',
      },
      {
        title: '处理异常场景',
        detail: '为无效输入、缺失数据和外部失败补充处理。',
      },
      {
        title: '得到可运行项目',
        detail: '从全新启动开始走通项目的核心流程。',
      },
    ],
  },
  {
    number: 12,
    phase: '方向实践',
    title: '测试与发布',
    goal: '验证、说明并展示毕业项目，总结后续学习方向。',
    outcome: '项目说明与复盘',
    tasks: [
      {
        title: '编写基础测试',
        detail: '为一个核心函数编写正常和边界场景测试。',
      },
      {
        title: '整理项目结构',
        detail: '删除无用文件，并统一模块、变量和目录命名。',
      },
      {
        title: '补充使用说明',
        detail: '写明安装、运行、示例输入和常见问题。',
      },
      {
        title: '完成最终自测',
        detail: '按功能清单逐项验证，并记录和修复发现的问题。',
      },
      {
        title: '发布或录制演示',
        detail: '发布可访问版本，或录制一段完整操作演示。',
      },
      {
        title: '完成学习复盘',
        detail: '总结已掌握内容、主要困难和下一阶段计划。',
      },
    ],
  },
]

function createTasks(
  weekNumber: number,
  tasks: TaskBlueprint[],
): CurriculumTask[] {
  return tasks.map((task, index) => ({
    id: `w${weekNumber}-d${index + 1}`,
    title: task.title,
    detail: task.detail,
    suggestedDay: (index + 1) as CurriculumTask['suggestedDay'],
  }))
}

export const curriculum: CurriculumWeek[] = weekBlueprints.map((week) => ({
  ...week,
  tasks: createTasks(week.number, week.tasks),
}))

export const learningProjects: LearningProject[] = [
  {
    id: 'syntax-basics',
    phase: '第 1 阶段',
    title: '基础语法项目',
    options: ['计算器', '猜数字游戏'],
    description: '选择一个小程序，综合使用变量、条件、循环和函数。',
  },
  {
    id: 'data-and-files',
    phase: '第 2 阶段',
    title: '数据与文件项目',
    options: ['通讯录', '成绩统计程序'],
    description: '选择一个项目，练习容器、文件读写和数据整理。',
  },
  {
    id: 'complete-application',
    phase: '第 3 阶段',
    title: '综合应用项目',
    options: ['记账程序', '图书管理系统'],
    description: '完成一个包含多项操作、持久化和异常处理的程序。',
  },
  {
    id: 'graduation-project',
    phase: '第 4 阶段',
    title: '毕业项目',
    options: ['自动化', 'Web', '数据分析'],
    description: '选择一个方向，完成可运行、可说明、可展示的项目。',
  },
]

export const allTaskIds = curriculum.flatMap((week) =>
  week.tasks.map((task) => task.id),
)

export function getWeek(number: number) {
  return curriculum.find((week) => week.number === number)
}
